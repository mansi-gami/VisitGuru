const cron = require("node-cron");
const admin = require("../utils/notification.json");
const Vendor = require("../model/vendorassign.model.js");
const Notification = require("../model/notification.model.js");
const { Freelancer } = require("../model/freelancer.model.js");
const { sendNotification ,sendNotificationToAll} = require("../utils/Notification.js");

const Vendorassign = require("../model/vendorassign.model.js");
const {Bookservice} = require("../model/bookservice.model.js");

const { User } = require("../model/user.model");
const Subscription = require("../model/Subscription.js");
const {Category} = require("../model/category.model.js"); 
const { DateTime } = require("luxon");

const sendNotificationToVendor = async (req, res) => {
  try {
    const {
      title,
      body,
      description,
      categoryName,
      type,
      audience,
      role,
      videoUrl: videoUrlFromBody,
    } = req.body;

    const missingFields = [];
    if (!title) missingFields.push("title");
    if (!body) missingFields.push("body");
    if (!categoryName) missingFields.push("categoryName");
    if (!audience) missingFields.push("audience");
    if (!role) missingFields.push("role");
    if (!type) missingFields.push("type");

    // Determine final video URL (uploaded file or provided URL)
    let finalVideoUrl = null;
    if (type === "Video") {
      if (req.file) {
        finalVideoUrl = `/public/temp/${req.file.filename}`;
      } else if (videoUrlFromBody) {
        finalVideoUrl = videoUrlFromBody;
      } else {
        missingFields.push("video (file) or videoUrl (body)");
      }
    }

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(", ")}`,
        debug: { providedFields: req.body },
      });
    }

    if (!["Text", "Video"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid type. Must be Text or Video.",
      });
    }

    if (!["all", "subscribed", "nonsubscribed"].includes(audience)) {
      return res.status(400).json({ success: false, message: "Invalid audience type." });
    }

    if (!["vendor", "employee", "user"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role type." });
    }

    // Fetch category IDs
    let categoryIds = [];
    if (categoryName.toLowerCase() === "all") {
      const allCategories = await Category.find().lean();
      categoryIds = allCategories.map((c) => c._id);
    } else {
      const category = await Category.findOne({
        categoryName: { $regex: `^${categoryName}$`, $options: "i" },
      }).lean();
      if (!category) {
        return res.status(400).json({
          success: false,
          message: `Category "${categoryName}" not found.`,
        });
      }
      categoryIds = [category._id];
    }

    // Fetch users based on role
    let users = [];

    if (role === "vendor") {
      const matchStage = categoryName.toLowerCase() === "all" ? {} : { category: { $in: categoryIds } };
      users = await Freelancer.aggregate([
        { $match: matchStage },
        {
          $lookup: {
            from: "subscriptions",
            localField: "_id",
            foreignField: "userId",
            as: "subscriptionData",
          },
        },
        {
          $addFields: {
            subscription: {
              $arrayElemAt: [
                {
                  $filter: {
                    input: "$subscriptionData",
                    as: "sub",
                    cond: { $eq: ["$$sub.isActive", true] },
                  },
                },
                0,
              ],
            },
          },
        },
        {
          $addFields: {
            subscriptionStatus: {
              $cond: {
                if: { $in: ["$subscription.planName", ["Silver", "Gold", "Platinum"]] },
                then: "subscribed",
                else: "nonsubscribed",
              },
            },
          },
        },
      ]);

      if (audience === "subscribed") {
        users = users.filter((user) => user.subscriptionStatus === "subscribed");
      } else if (audience === "nonsubscribed") {
        users = users.filter((user) => user.subscriptionStatus === "nonsubscribed");
      }

    } else if (role === "employee") {
      const matchStage = categoryName.toLowerCase() === "all" ? {} : { category: { $in: categoryIds } };
      users = audience === "all" ? await Employee.find(matchStage).lean() : [];

    } else if (role === "user") {
      const matchStage = categoryName.toLowerCase() === "all" ? {} : { category: { $in: categoryIds } };
      users = await User.find(matchStage).lean();
    }

    if (!users.length) {
      return res.status(200).json({
        success: true,
        message: `No ${role}s found.`,
      });
    }

    // Save notifications + send push
    await Promise.all(
      users.map(async (user) => {
        const notificationData = {
          title,
          body,
          description,
          type,
          audience,
          role,
          categoryIds,
          seen: false,
          ...(role === "vendor" && { shopID: user._id }),
          ...(role === "employee" && { empId: user._id }),
          ...(role === "user" && { userId: user._id }),
          ...(type === "Video" && finalVideoUrl && { videoUrl: finalVideoUrl }),
        };

        const savedNotification = await Notification.create(notificationData);

        // 🔹 Call sendNotification to actually push
        if (user.fcmToken) {
          await sendNotification({
            token: user.fcmToken,
            title,
            description: body, // use body as push description
            freelancerId: role === "vendor" ? user._id : undefined,
            employeeId: role === "employee" ? user._id : undefined,
            recipientType: role === "vendor" ? "freelancer" : role,
          });
        }

        return savedNotification;
      })
    );

    return res.status(200).json({
      success: true,
      message: `${users.length} notifications sent to ${role}s.`,
      debug: { count: users.length },
    });

  } catch (error) {
    console.error("Notification Error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};






// exports.getNotificationsByVendor = async (req, res) => {
//   try {
//     const { vendorId } = req.params;

//     const notifications = await Notification.find({ vendorId }).sort({ sentAt: -1 });

//     res.status(200).json({
//       success: true,
//       count: notifications.length,
//       data: notifications,
//     });
//   } catch (error) {
//     console.error("Error fetching notifications:", error);
//     res.status(500).json({
//       success: false,
//       message: "Failed to fetch notifications.",
//       error,
//     });
//   }
// };



// const getAllNotifications = async (req, res) => {
// const getAllNotifications = async (req, res) => {
const getAllNotifications = async (req, res) => {
  try {
    const userId = req.user._id;
    const { markSeen = false } = req.body; // ðŸ”¸ pass `markSeen: true` in POST body to reset seen

    // Determine role
    const freelancer = await Freelancer.findById(userId);
    const employee = !freelancer ? await Employee.findById(userId) : null;
    const user = !freelancer && !employee ? await User.findById(userId) : null;

    if (!freelancer && !employee && !user) {
      return res.status(401).json({ success: false, message: "Unauthorized role" });
    }

    // Build query
    let query = {};
    if (freelancer) query.shopID = userId;
    else if (employee) query.empId = userId;
    else if (user) query.userId = userId;

    // ðŸ”¸ Mark as seen only if requested
    if (markSeen) {
      await Notification.updateMany(query, { $set: { seen: true } });
    }

    // ðŸ”¹ Get all notifications
    const notifications = await Notification.find(query).sort({ createdAt: -1 });

    // ðŸ”¹ Get count of unseen
    const unseenCount = await Notification.countDocuments({ ...query, seen: false });

    return res.status(200).json({
      success: true,
      message: "Notifications fetched successfully",
      unseenCount,
      data: notifications,
    });
  } catch (error) {
    console.error("Error in getAllNotificationsWithSeenUpdate:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching notifications",
      error: error.message,
    });
  }
};




const {Employee} = require("../model/employee.model.js"); 

// const getNotificationsByEmployee = async (req, res) => {
const getNotificationsByEmployee = async (req, res) => {
  try {
    const { empId } = req.params;

    if (!empId) {
      return res.status(400).json({
        success: false,
        message: "empId is required in URL params",
      });
    }

    const employeeExists = await Employee.findById(empId);
    if (!employeeExists) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    // âœ… First mark all unseen notifications as seen
    await Notification.updateMany(
      { empId, seen: false },
      { $set: { seen: true } }
    );

    // âœ… Then fetch updated notifications
    const notifications = await Notification.find({ empId }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Employee notifications fetched and marked as seen",
      count: notifications.length,
      data: notifications.map((notif) => ({
        _id: notif._id,
        title: notif.title,
        message: notif.message,
        seen: true, // all are now seen
        createdAt: notif.createdAt,
      })),
    });
  } catch (error) {
    console.error("Fetch and update employee notifications error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching/updating employee notifications",
      error: error.message,
    });
  }
};
const getNotificationHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const notifications = await Notification.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('categoryIds', 'categoryName')
      .allowDiskUse(true);

    if (!notifications.length) {
      return res.status(200).json({
        success: true,
        message: "No notification history found.",
        data: [],
      });
    }

    const history = notifications.map((n) => ({
      id: n._id,
      title: n.title,
      body: n.body,
      description: n.description || '',
      type: n.type,
      role: n.role,
      audience: n.audience,
      categories: Array.isArray(n.categoryIds)
        ? n.categoryIds.map((cat) => cat.categoryName)
        : [],
      videoUrl: n.videoUrl || null,
      sentAt: n.createdAt,
    }));

    return res.status(200).json({
      success: true,
      message: `${history.length} notifications found.`,
      page,
      limit,
      data: history,
    });
  } catch (error) {
    console.error('❌ Notification History Error:', error);
    return res.status(500).json({
      success: false,
      message: `Internal Server Error: ${error.message}`,
    });
  }
};




//selected send notification

const mongoose = require("mongoose");

const NotificationHistory = require('../model/notification.model.js');
const selectsendNotification = async (req, res) => {
  try {
    const { title, body, type, videoUrl, selectedIds } = req.body;

    // Parse selectedIds safely
    let ids = [];
    try {
      ids = typeof selectedIds === "string" ? JSON.parse(selectedIds) : selectedIds;
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: "selectedIds must be a valid JSON array.",
      });
    }

    // Validate required fields
    const missingFields = [];
    if (!title) missingFields.push("title");
    if (!body) missingFields.push("body");
    if (!type) missingFields.push("type");
    if (!ids || !Array.isArray(ids) || ids.length === 0)
      missingFields.push("selectedIds");

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(", ")}`,
      });
    }

    // Fetch vendors
    const vendorIds = ids.map((id) => new mongoose.Types.ObjectId(id));
    const vendors = await Freelancer.find({ _id: { $in: vendorIds } });

    if (!vendors.length) {
      return res.status(200).json({
        success: true,
        message: "No vendors found with provided IDs.",
      });
    }

    // 🔁 Send notifications (FCM + DB)
    const sendResults = await Promise.all(
      vendors.map(async (vendor) => {
        const data = {
          title,
          description: body,
          token: vendor.fcmToken, // Assuming 'fcmToken' is stored in Freelancer schema
          freelancerId: vendor._id,
          recipientType: "freelancer",
        };

        // 1. 📲 Send Push Notification via your utility
        const pushResult = await sendNotification(data);

        // 2. 🗃️ Save Notification Record (same as before)
        const notificationData = {
          title,
          body,
          type,
          role: "vendor",
          audience: "selected",
          shopID: vendor._id,
          seen: false,
        };

        if (type === "Video" && videoUrl?.length > 0) {
          notificationData.videoUrl = videoUrl;
        }

        await Notification.create(notificationData);

        return {
          vendorId: vendor._id,
          pushStatus: pushResult.success ? "sent" : "failed",
          error: pushResult?.error || null,
        };
      })
    );

    // Log Notification History
    const history = await NotificationHistory.create({
      title,
      body,
      type,
      role: "vendor",
      audience: "selected",
      videoUrl: type === "Video" && videoUrl?.length > 0 ? videoUrl : undefined,
      totalSent: vendors.length,
      sentToIds: vendorIds,
      createdBy: null, // no token
    });

    return res.status(200).json({
      success: true,
      message: `${vendors.length} notification(s) sent.`,
      history,
      results: sendResults,
    });

  } catch (error) {
    console.error("Notification Error:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};



const sentNotifications = {}; // { "2025-09-18_08:00": Set([userId1, userId2]) }


// 🟢 Prevent duplicate cron initialization
if (!global.notificationJobsInitialized) {
  global.notificationJobsInitialized = false;
}

 const startNotificationJobs = () => {
  // 🛑 Stop duplicate starts (important fix)
  if (global.notificationJobsInitialized) {
    console.log("⚠️ Notification jobs already initialized — skipping duplicate start.");
    return;
  }

  global.notificationJobsInitialized = true;
  console.log("🔔 Initializing daily notification cron jobs...");

  // --------------------------
  // Helper function
  // --------------------------
  const sendOncePerUser = async (timeKey, title, description) => {
    if (!sentNotifications[timeKey]) {
      sentNotifications[timeKey] = new Set();
    }

    // Fetch freelancers (vendors)
    const vendors = await Freelancer.find({
      fcmToken: { $exists: true, $ne: "" },
    }).select("_id fullName fcmToken");

    // Fetch employees
    const employees = await Employee.find({
      fcmToken: { $exists: true, $ne: "" },
    }).select("_id firstName lastName fcmToken");

    // Combine both groups
    const allUsers = [
      ...vendors.map((v) => ({
        _id: v._id.toString(),
        name: v.fullName,
        fcmToken: v.fcmToken,
        userType: "Vendor",
      })),
      ...employees.map((e) => ({
        _id: e._id.toString(),
        name: `${e.firstName} ${e.lastName}`,
        fcmToken: e.fcmToken,
        userType: "Employee",
      })),
    ];

    console.log(`📢 Starting notification batch: ${title} (${allUsers.length} users)`);

    for (const user of allUsers) {
      if (sentNotifications[timeKey].has(user._id)) continue;

      try {
        await sendNotification({
          token: user.fcmToken,
          title,
          description,
          userId: user._id,
          userType: user.userType,
          name: user.name,
        });

        sentNotifications[timeKey].add(user._id);
        console.log(`✅ Sent "${title}" to ${user.name} (${user.userType})`);

        // Wait 2 seconds between notifications
        await new Promise((resolve) => setTimeout(resolve, 2000));
      } catch (err) {
        console.error(`❌ Failed to send to ${user.name}:`, err.message);
      }
    }

    console.log(`✅ All notifications for "${title}" completed.`);
  };

  // --------------------------
  // CRON Schedules
  // --------------------------

  // 8:00 AM Notification
  cron.schedule("0 8 * * *", async () => {
    const dateKey = new Date().toISOString().slice(0, 10);
    const timeKey = `${dateKey}_08:00`;
    await sendOncePerUser(timeKey, "Good Morning 🌅", "Your clock time has started - 08:00 AM!");
  });

  // 🕑 2:00 PM Notification
  cron.schedule("0 14 * * *", async () => {
    const dateKey = new Date().toISOString().slice(0, 10);
    const timeKey = `${dateKey}_14:00`;
    await sendOncePerUser(timeKey, "Good Afternoon ☀️", "Keep up the great work! It’s 02:00 PM.");
  });

  // 8:00 PM Notification
  cron.schedule("0 20 * * *", async () => {
    const dateKey = new Date().toISOString().slice(0, 10);
    const timeKey = `${dateKey}_20:00`;
    await sendOncePerUser(timeKey, "Good Evening 🌆", "Clock out time! Your workday ended at 08:00 PM.");
  });

  console.log("✅ Daily notification cron jobs started (single instance).");
};


const startTaskNotificationJobs = () => {
  cron.schedule("* * * * *", async () => {
    try {
      const now = DateTime.now().setZone("Asia/Kolkata");
      const targetTime = now.plus({ minutes: 30 });

      // Notification window (1 min margin)
      const startWindow = targetTime.minus({ minutes: 1 }).toJSDate();
      const endWindow = targetTime.plus({ minutes: 1 }).toJSDate();

      console.log(`🕒 Checking tasks for reminders at ${now.toISO()}`);

      // Fetch tasks within 30 min window
      const tasks = await Vendorassign.find({
        date: { $gte: startWindow, $lte: endWindow }, // assuming "date" field is task start time
      })
        .populate({
          path: "empId",
          model: "Freelancer",
          select: "fullName fcmToken",
        })
        .populate({
          path: "employeeId",
          model: "Employee",
          select: "fullName fcmToken",
        })
        .populate({
          path: "bookingId",
          model: "Bookservice",
          select: "bookingNumber serviceID",
        })
        .lean();

      for (const task of tasks) {
        let recipient = null;
        let recipientType = null;

        // Check if task assigned to Freelancer
        if (task.empId?.fcmToken) {
          recipient = task.empId;
          recipientType = "freelancer";
        }

        // Or check if assigned to Employee
        if (!recipient && task.employeeId?.fcmToken) {
          recipient = task.employeeId;
          recipientType = "employee";
        }

        if (!recipient) continue;

        const taskTime = DateTime.fromJSDate(task.date)
          .setZone("Asia/Kolkata")
          .toFormat("hh:mm a");

        const services = (task.bookingId?.serviceID || [])
          .map((svc) => svc.serviceName || "")
          .join(", ");

        const message = `Your task is starting at ${taskTime}. Services: ${services}`;

        await sendNotification({
          token: recipient.fcmToken,
          title: "Upcoming Task ⏰",
          description: message,
          freelancerId: recipientType === "freelancer" ? recipient._id : null,
          employeeId: recipientType === "employee" ? recipient._id : null,
          recipientType,
        });

        console.log(`✅ Sent task reminder to ${recipient.fullName} at ${taskTime}`);
      }
    } catch (error) {
      console.error("Task Notification Cron Error:", error);
    }
  });

  console.log("🔔 Task notification cron job started (30 mins before tasks).");
};



const deleteAllNotifications = async (req, res) => {
  try {
    // ❗ No authentication check — this is open
    // Optionally, you can restrict it with some secret key in req.query or req.body

    await Notification.deleteMany({}); // ❌ Deletes the entire collection content

    return res.status(200).json({
      success: true,
      message: "All notifications permanently deleted from the database.",
    });
  } catch (error) {
    console.error("Error in deleteAllNotificationsForAdmin:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while deleting all notifications",
      error: error.message,
    });
  }
};


module.exports = { getAllNotifications,startNotificationJobs ,getNotificationsByEmployee ,sendNotificationToVendor , getNotificationHistory ,selectsendNotification,startTaskNotificationJobs,deleteAllNotifications};

