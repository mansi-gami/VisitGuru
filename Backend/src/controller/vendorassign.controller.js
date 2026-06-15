const Vendorassign = require("../model/vendorassign.model");
const mongoose = require("mongoose");
const { Employee } = require("../model/employee.model");
const { Freelancer } = require("../model/freelancer.model");
const { Bookservice } = require("../model/bookservice.model");
const { User } = require("../model/user.model");
const {Service} = require("../model/service.model");
const { sendNotification ,sendNotificationEmployee } = require("../utils/Notification.js");
const Notification = require("../model/notification.model.js");
const  {Invoice} = require('../model/invoice.model.js');



//Vendor Assign Task
// const vendorassignTask = async (req, res) => {
//     try {
//         const shopId = req.user._id;
//         const { empId, bookingId, date, time } = req.body;

//         if (!empId || !bookingId || !date || !time) {
//             return res.status(400).json({
//                 success: false,
//                 message: "All fields are required (empId, bookingId, date, time).",
//             });
//         }

//         // Check employee exists
//         const employee = await Employee.findById(empId);
//         if (!employee) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Employee not found.",
//             });
//         }

//         // Create task assignment
//         const newTask = new Vendorassign({
//             shopId,
//             empId,
//             bookingId,
//             status: "Pending",
//             date: new Date(date),
//             time: new Date(`${date}T${time}:00Z`)
//         });

//         await newTask.save();

//         // Update booking status to "Assigned"
//         await Bookservice.findByIdAndUpdate(bookingId, {
//             $set: { status: "Assigned" }
//         });

//         res.json({
//             success: true,
//             message: "Task assigned successfully.",
//             data: newTask,
//         });

//     } catch (error) {
//         return res.status(500).json({
//             success: false,
//             message: "Error assigning task.",
//             error: error.message,
//         });
//     }
// };

// const vendorassignTask = async (req, res) => {
//   try {
//     const shopId = req.user._id;
//     const { empId, bookingId, date, time } = req.body;

//     if (!empId || !bookingId || !date || !time) {
//       return res.status(400).json({
//         success: false,
//         message: "All fields are required: empId, bookingId, date, time.",
//       });
//     }

//     // âœ… Check employee exists
//     const employee = await Employee.findById(empId);
//     if (!employee) {
//       return res.status(404).json({ success: false, message: "Employee not found." });
//     }

//     const taskDate = new Date(`${date}T${time}:00`);

//     // ðŸ”¹ Step 1: Update all other assignments â†’ reset default & seen
//     await Vendorassign.updateMany(
//       { bookingId, empId: { $ne: empId } },
//       { $set: { status: "Rejected", isDefault: false, seen: false } }
//     );

//     // ðŸ”¹ Step 2: Check if this emp already has assignment
//     let assignment = await Vendorassign.findOne({ bookingId, empId });

//     if (assignment) {
//       assignment.status = "Pending";
//       assignment.date = new Date(date);
//       assignment.time = taskDate;
//       assignment.isDefault = true;  // âœ… assigned emp default
//       assignment.seen = true;       // âœ… assigned emp seen
//       await assignment.save();
//     } else {
//       assignment = new Vendorassign({
//         shopId,
//         empId,
//         bookingId,
//         status: "Pending",
//         date: new Date(date),
//         time: taskDate,
//         isDefault: true,  // âœ… only current emp
//         seen: true,
//       });
//       await assignment.save();
//     }

//     // âœ… Update booking status
//     await Bookservice.findByIdAndUpdate(bookingId, { $set: { status: "Assigned" } });

//     // âœ… Notifications logic same (Vendor + Employee)
//     const freelancer = await Freelancer.findById(shopId);
//     const booking = await Bookservice.findById(bookingId).populate("userID", "fullName");

//     const title = "New Task Assigned";
//     const description = `Task assigned for booking by ${
//       booking?.userID?.fullName || "User"
//     } on ${date} at ${time}`;

//     if (freelancer?.fcmToken) {
//       await sendNotification({ token: freelancer.fcmToken, title, description });
//       await Notification.create({
//         shopID: shopId,
//         empId,
//         userId: booking.userID,
//         title,
//         body: description,
//       });
//     }

//     if (employee?.fcmToken) {
//       await sendNotification({
//         token: employee.fcmToken,
//         title: "New Task Assigned",
//         description: `You have been assigned a new task on ${date} at ${time}`,
//       });

//       await Notification.create({
//         shopID: shopId,
//         empId,
//         userId: booking.userID,
//         title: "Task Assigned",
//         body: `You have been assigned a task for booking by ${
//           booking?.userID?.fullName || "User"
//         }`,
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Task assigned successfully.",
//       data: assignment,
//     });
//   } catch (error) {
//     console.error("Vendor Assign Error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Error assigning task.",
//       error: error.message,
//     });
//   }
// };


const vendorassignTask = async (req, res) => {
  try {
    const shopId = req.user._id;
    const { empId, bookingId, date, time } = req.body;

    if (!empId || !bookingId || !date || !time) {
      return res.status(400).json({
        success: false,
        message: "All fields are required: empId, bookingId, date, time.",
      });
    }

    // ✅ Check employee exists
    const employee = await Employee.findById(empId);
    if (!employee) {
      return res.status(404).json({ success: false, message: "Employee not found." });
    }

    const taskDate = new Date(`${date}T${time}:00`);

    // 🔹 Step 1: Reset other assignments
    await Vendorassign.updateMany(
      { bookingId, empId: { $ne: empId } },
      { $set: { status: "Rejected", isDefault: false, seen: false } }
    );

    // 🔹 Step 2: Assign this emp (update or create)
    let assignment = await Vendorassign.findOne({ bookingId, empId });

    if (assignment) {
      assignment.status = "Pending";
      assignment.date = new Date(date);
      assignment.time = taskDate;
      assignment.isDefault = true;
      assignment.seen = true;
      assignment.isRejected = false; // ✅ reset flag on reassignment
      await assignment.save();
    } else {
      assignment = new Vendorassign({
        shopId,
        empId,
        bookingId,
        status: "Pending",
        date: new Date(date),
        time: taskDate,
        isDefault: true,
        seen: true,
        isRejected: false, // ✅ ensure flag is false for new assignment
      });
      await assignment.save();
    }

    // ✅ Update booking status
    await Bookservice.findByIdAndUpdate(bookingId, { $set: { status: "Assigned" } });

    // ✅ Fetch freelancer (vendor) & booking info
    const freelancer = await Freelancer.findById(shopId).lean();
    const booking = await Bookservice.findById(bookingId)
      .populate("userID", "fullName")
      .lean();

    const vendorName = freelancer?.shopName || freelancer?.fullName || "Vendor";

    // ==============================
    // ✅ Notify Vendor (if token exists)
    // ==============================
    const vendorTitle = "New Task Assigned";
    const vendorDescription = `Task assigned for booking by ${
      booking?.userID?.fullName || "User"
    } on ${date} at ${time}`;

    if (freelancer?.fcmToken) {
      await sendNotification({
        token: freelancer.fcmToken,
        title: vendorTitle,
        description: vendorDescription,
      });

      await Notification.create({
        shopID: shopId,
        empId,
        userId: booking?.userID?._id,
        title: vendorTitle,
        body: vendorDescription,
      });
    }

    // ==============================
    // ✅ Notify Employee (with vendor name + customer name)
    // ==============================
    if (employee?.fcmToken) {
      const customerName = booking?.userID?.fullName || "Customer";
      const employeeTitle = "New Task Assigned";
      const employeeDescription = `You have been assigned a new task by ${vendorName} for ${customerName} on ${date} at ${time}`;

      await sendNotificationEmployee({
        token: employee.fcmToken,
        title: employeeTitle,
        description: employeeDescription,
        employeeId: employee._id,
      });

      await Notification.create({
        employeeID: employee._id,
        shopID: shopId,
        title: employeeTitle,
        body: employeeDescription,
        fcmToken: employee.fcmToken,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task assigned successfully.",
      data: assignment,
    });
  } catch (error) {
    console.error("Vendor Assign Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error assigning task.",
      error: error.message,
    });
  }
};




// const taskGetemp = async (req, res) => {
//   try {
//     const { empId } = req.body;

//     if (!empId || !mongoose.Types.ObjectId.isValid(empId)) {
//       return res.status(400).json({
//         success: false,
//         message: "Valid empId is required",
//       });
//     }

//     let assignments = await Vendorassign.find({ empId })
//       .sort({ createdAt: -1 })
//       .populate({
//         path: "bookingId",
//         model: "Bookservice",
//         select:
//           "bookingNumber userID serviceID status description shopId createdAt date time",
//         populate: {
//           path: "userID",
//           model: "User",
//           select: "fullName mobile address city pincode",
//         },
//       })
//       .lean();

//     const seenBookings = new Set();
//     assignments = assignments.filter((a) => {
//       const bid = a.bookingId?._id?.toString();
//       if (!bid || seenBookings.has(bid)) return false;
//       seenBookings.add(bid);
//       return true;
//     });

//     const bookingIds = assignments
//       .map((item) => item.bookingId?._id)
//       .filter(Boolean);
//     const invoices = await Invoice.find({ bookID: { $in: bookingIds } })
//       .select("bookID status createdAt")
//       .lean();

//     const invoiceMap = {};
//     for (const inv of invoices) {
//       if (inv.status === "Completed") {
//         invoiceMap[inv.bookID.toString()] = {
//           status: "Completed",
//           completedDate: inv.createdAt,
//         };
//       }
//     }

//     const response = [];
//     let totalEarning = 0;

//     for (const item of assignments) {
//       const booking = item.bookingId;
//       if (!booking) continue;

//       // Populate services
//       const services = [];
//       for (const svc of booking.serviceID || []) {
//         const serviceId = svc.service || svc;
//         const quantity = svc.quantity || 1;
//         const serviceData = await Service.findById(serviceId).select(
//           "serviceName price"
//         );
//         if (serviceData) {
//           const subtotal = serviceData.price * quantity;
//           totalEarning += subtotal;
//           services.push({
//             serviceId: serviceData._id,
//             serviceName: serviceData.serviceName,
//             price: serviceData.price,
//             quantity,
//             subtotal,
//           });
//         }
//       }

//       const invoiceDetails = invoiceMap[booking._id.toString()] || null;
//       const bookingStatus = invoiceDetails?.status || booking.status;

//       // Format dates
//       const taskDate = item.date
//         ? DateTime.fromJSDate(new Date(item.date))
//             .setZone("Asia/Kolkata")
//             .toFormat("yyyy-MM-dd")
//         : "N/A";

//       const taskTime = item.time
//         ? DateTime.fromJSDate(new Date(item.time))
//             .setZone("Asia/Kolkata")
//             .toFormat("hh:mm a")
//         : "N/A";

//       const fixDate = item.fixDate
//         ? DateTime.fromJSDate(new Date(item.fixDate))
//             .setZone("Asia/Kolkata")
//             .toFormat("yyyy-MM-dd")
//         : null;

//       response.push({
//         id: item._id,
//         bookingId: booking._id,
//         bookingNumber: booking.bookingNumber || "N/A",
//         isRescheduled: item.isRescheduled || false,
//         isDefault: !!item.isDefault,
//         seen: !!item.seen,
//         status: item.status || "Pending",
//         fixDate, // ðŸ‘ˆ Added here
//         completedDate: invoiceDetails?.completedDate
//           ? DateTime.fromJSDate(invoiceDetails.completedDate)
//               .setZone("Asia/Kolkata")
//               .toFormat("yyyy-MM-dd")
//           : null,
//         booking: {
//           user: {
//             fullName: booking.userID?.fullName || "",
//             mobile: booking.userID?.mobile || "",
//             address: booking.userID?.address || "",
//             city: booking.userID?.city || "",
//             pincode: booking.userID?.pincode || "",
//           },
//           services,
//           status: bookingStatus,
//           description: booking.description || "",
//           date: taskDate,
//           time: taskTime,
//         },
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Tasks fetched successfully.",
//       totalEarning,
//       data: response,
//     });
//   } catch (error) {
//     console.error("taskGetemp error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Server error",
//       error: error.message,
//     });
//   }
// };


const { Ratecard } = require("../model/ratecard.model.js");

const {Category} = require("../model/category.model.js");
const { v4: uuidv4 } = require("uuid");

const taskGetemp = async (req, res) => {
  try {
    const { empId } = req.body;

    if (!empId || !mongoose.Types.ObjectId.isValid(empId)) {
      return res.status(400).json({
        success: false,
        message: "Valid empId is required",
      });
    }

    // 🔹 Fetch assignments
    const assignments = await Vendorassign.aggregate([
      { $match: { empId: new mongoose.Types.ObjectId(empId) } },
      { $sort: { createdAt: -1 } },

      // join booking
      {
        $lookup: {
          from: "bookservices",
          localField: "bookingId",
          foreignField: "_id",
          as: "booking",
        },
      },
      { $unwind: { path: "$booking", preserveNullAndEmptyArrays: true } },

      // join user
      {
        $lookup: {
          from: "users",
          localField: "booking.userID",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },

      // join invoices
      {
        $lookup: {
          from: "invoices",
          localField: "booking._id",
          foreignField: "bookID",
          as: "invoices",
        },
      },
      {
        $addFields: {
          completedInvoice: {
            $first: {
              $filter: {
                input: "$invoices",
                as: "inv",
                cond: { $eq: ["$$inv.status", "Completed"] },
              },
            },
          },
        },
      },

      {
        $project: {
          bookingId: "$booking._id",
          bookingNumber: "$booking.bookingNumber",
          bookingStatus: "$booking.status",
          description: "$booking.description",
          bookingServices: "$booking.serviceID",

          assignDate: "$date",
          assignTime: "$time",

          user: "$user",

          empAssignStatus: "$status",
          isRejected: 1, // ✅ Include exact flag from DB
          isRescheduled: 1,
          isDefault: 1,
          seen: 1,
          fixDate: 1,
          completedDate: "$completedInvoice.createdAt",
          completedSnapshot: 1,
        },
      },
    ]);

    // collect service & ratecard IDs
    const allIds = [];
    assignments.forEach((a) =>
      (a.bookingServices || []).forEach((svc) => {
        if (svc?.service) allIds.push(svc.service.toString());
        if (svc?.ratecard) allIds.push(svc.ratecard.toString());
      })
    );

    const [services, ratecards, categories] = await Promise.all([
      Service.find({ _id: { $in: allIds } })
        .select("serviceName price category description")
        .lean(),
      Ratecard.find({ _id: { $in: allIds } })
        .select("rateCardName Description ServiceCharge category")
        .lean(),
      Category.find()
        .select("categoryName")
        .lean(),
    ]);

    const serviceMap = {};
    services.forEach((s) => (serviceMap[s._id.toString()] = s));

    const ratecardMap = {};
    ratecards.forEach((r) => (ratecardMap[r._id.toString()] = r));

    const categoryMap = {};
    categories.forEach((c) => (categoryMap[c._id.toString()] = c.categoryName));

    // prepare response
    let totalEarning = 0;
    const response = [];

    for (const item of assignments) {
      let servicesList = [];
      let serviceTotal = 0;

      // ✅ Use frozen snapshot if available
      if (
        item.completedSnapshot?.services?.length &&
        item.bookingStatus === "Completed"
      ) {
        servicesList = item.completedSnapshot.services.map((svc) => {
          serviceTotal += svc.subtotal || 0;
          return svc;
        });
      } else {
        // ❌ Build fresh from booking services
        for (const svc of item.bookingServices || []) {
          const id = svc.service?.toString() || svc.ratecard?.toString();
          const qty = svc.quantity || 1;

          const serviceData = serviceMap[id];
          const ratecardData = ratecardMap[id];

          if (serviceData) {
            const subtotal = Number(serviceData.price) * qty;
            serviceTotal += subtotal;
            servicesList.push({
              uuid: uuidv4(),
              serviceId: serviceData._id,
              serviceName: serviceData.serviceName,
              price: Number(serviceData.price),
              quantity: qty,
              subtotal,
              category: serviceData.category
                ? {
                    _id: serviceData.category,
                    name: categoryMap[serviceData.category.toString()] || null,
                  }
                : null,
              type: "Service",
              isLocked: true,
            });
          } else if (ratecardData) {
            const subtotal = Number(ratecardData.ServiceCharge) * qty;
            serviceTotal += subtotal;
            servicesList.push({
              uuid: uuidv4(),
              serviceId: ratecardData._id,
              serviceName:
                ratecardData.Description ||
                ratecardData.rateCardName ||
                "Service",
              price: Number(ratecardData.ServiceCharge),
              quantity: qty,
              subtotal,
              category: ratecardData.category
                ? {
                    _id: ratecardData.category,
                    name: categoryMap[ratecardData.category.toString()] || null,
                  }
                : null,
              type: "Ratecard",
              isLocked: true,
            });
          }
        }

        // 🔒 Freeze snapshot if status is Completed
        if (item.bookingStatus === "Completed" && servicesList.length > 0) {
          await Vendorassign.findByIdAndUpdate(item._id, {
            $set: {
              "completedSnapshot.services": servicesList,
              "completedSnapshot.amount": serviceTotal,
              "completedSnapshot.frozenAt": new Date(),
            },
          });
        }
      }

      totalEarning += serviceTotal;

      // format dates
      let taskDate = "N/A";
      let taskTime = "N/A";
      if (item.assignDate && item.assignTime) {
        const dt = DateTime.fromJSDate(new Date(item.assignTime)).setZone(
          "Asia/Kolkata"
        );
        taskDate = DateTime.fromJSDate(new Date(item.assignDate))
          .setZone("Asia/Kolkata")
          .toFormat("yyyy-MM-dd");
        taskTime = dt.toFormat("hh:mm a");
      }

      const fixDate = item.fixDate
        ? DateTime.fromJSDate(item.fixDate)
            .setZone("Asia/Kolkata")
            .toFormat("yyyy-MM-dd")
        : null;

      const completedDate = item.completedDate
        ? DateTime.fromJSDate(item.completedDate)
            .setZone("Asia/Kolkata")
            .toFormat("yyyy-MM-dd")
        : null;

      response.push({
        bookingId: item.bookingId,
        bookingNumber: item.bookingNumber || "N/A",
        isRescheduled: !!item.isRescheduled,
        isDefault: !!item.isDefault,
        seen: !!item.seen,
        fixDate,
        completedDate,
        isRejected: !!item.isRejected, // ✅ exact flag from DB
        booking: {
          _id: item.bookingId,
          user: item.user,
          services: servicesList,
          status: item.bookingStatus,
          description: item.description || "",
          date: taskDate,
          time: taskTime,
        },
        amount: serviceTotal,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Tasks fetched successfully.",
      totalEarning,
      data: response,
    });
  } catch (error) {
    console.error("taskGetemp error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



// const Getempdata = async (req, res) => {
const Getempdata = async (req, res) => {
  try {
    const { empId } = req.body;

    if (!empId || !mongoose.Types.ObjectId.isValid(empId)) {
      return res.status(400).json({
        success: false,
        message: "Valid empId is required.",
      });
    }

    const data = await Vendorassign.find({ empId })
      .populate({
        path: "bookingId",
        model: "Bookservice",  // use string here
        select: "bookingNumber userID serviceID status description shopId",
        populate: [
          {
            path: "userID",
            model: "User",       // string here
            select: "fullName mobile address city pincode",
          },
          {
            path: "serviceID",
            model: "Service",    // string here
            select: "serviceName price",
          },
        ],
      })
      .lean();

    if (!data.length) {
      return res.status(404).json({
        success: false,
        message: "No records found for this empId.",
      });
    }

    const totalTasks = data.length;
    let totalEarning = 0;

    data.forEach((item) => {
      const services = Array.isArray(item.bookingId?.serviceID)
        ? item.bookingId.serviceID
        : [item.bookingId?.serviceID];

      services.forEach((service) => {
        const price = Number(service?.price);
        if (!isNaN(price)) {
          totalEarning += price;
        }
      });
    });

    return res.status(200).json({
      success: true,
      message: "Tasks fetched successfully.",
      totalTasks,
      totalEarning,
      data,
    });
  } catch (error) {
    console.error("Error in taskGetemp:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};





const updateUserByBookingId = async (req, res) => {
  try {
    const { bookingId, fullName, mobile } = req.body; // ÃƒÆ’Ã‚Â¢Ãƒâ€¦Ã¢â‚¬Å“ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ Correct for PATCH


    if (!bookingId || !fullName || !mobile) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const assignment = await Vendorassign.findOne({ bookingId }).populate({
      path: "bookingId",
      model: "Bookservice",
    });

    if (!assignment || !assignment.bookingId) {
      return res.status(404).json({ message: "Booking not found or not assigned" });
    }

    const userId = assignment.bookingId.userID;

    if (!userId) {
      return res.status(404).json({ message: "User not associated with this booking" });
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { fullName, mobile },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      message: "User info updated successfully",
      user: updatedUser,
    });

  } catch (error) {
    console.error("Update Error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};





// Reschedule task
// const rescheduleByEmp = async (req, res) => {
//     try {
//         const { taskId, newDate } = req.body;

//         if (!taskId || !newDate) {
//             return res.status(400).json({
//                 success: false,
//                 message: "taskId and newDate are required.",
//             });
//         }

//         const updatedTask = await Vendorassign.findByIdAndUpdate(
//             taskId,
//             {
//                 date: newDate,
//             },
//             { new: true }
//         );

//         if (!updatedTask) {
//             return res.status(404).json({
//                 success: false,
//                 message: "Task not found.",
//             });
//         }

//         res.json({
//             success: true,
//             message: "Task rescheduled successfully by employee.",
//             updatedTask,
//         });

//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: "Error while rescheduling.",
//             error: error.message,
//         });
//     }
// };



const { DateTime } = require("luxon");

const rescheduleByEmp = async (req, res) => {
  try {
    const { taskId, newDate, newTime } = req.body;

    if (!taskId || !newDate || !newTime) {
      return res.status(400).json({
        success: false,
        message: "taskId, newDate, and newTime are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid taskId.",
      });
    }

    // 🔹 Find task
    let task = await Vendorassign.findById(taskId)
      .populate("empId", "firstName lastName")
      .populate("shopId", "_id fcmToken shopName")
      .populate({
        path: "bookingId",
        populate: { path: "userID", select: "name fullName" }, // ✅ customer name
      });

    if (!task) {
      task = await Vendorassign.findOne({ bookingId: taskId })
        .populate("empId", "firstName lastName")
        .populate("shopId", "_id fcmToken shopName")
        .populate({
          path: "bookingId",
          populate: { path: "userID", select: "name fullName" },
        });
    }

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    // 🔹 Parse new date & time
    let combinedDateTimeIST = DateTime.fromFormat(
      `${newDate} ${newTime}`,
      "yyyy-MM-dd HH:mm",
      { zone: "Asia/Kolkata" }
    );

    if (!combinedDateTimeIST.isValid) {
      combinedDateTimeIST = DateTime.fromFormat(
        `${newDate} ${newTime}`,
        "yyyy-MM-dd hh:mm a",
        { zone: "Asia/Kolkata" }
      );
    }

    if (!combinedDateTimeIST.isValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid date or time format.",
      });
    }

    const newDateTime = combinedDateTimeIST.toJSDate();

    // 🔹 Update only reschedule fields
    task.date = newDateTime;
    task.time = newDateTime;
    task.isRescheduled = true;
    task.rescheduledAt = new Date();
    task.rescheduledBy = "employee"; // ✅ mark who rescheduled

    await task.save();

    // 🔹 Prepare notification data
    const empName = task.empId
      ? `${task.empId.firstName} ${task.empId.lastName}`
      : "Employee";

    // Prefer `name`, fallback `fullName`
    const customerName =
      task.bookingId?.userID?.name ||
      task.bookingId?.userID?.fullName ||
      "Customer";

    const formattedDate = DateTime.fromJSDate(newDateTime)
      .setZone("Asia/Kolkata")
      .toFormat("yyyy-MM-dd");

    const formattedTime = DateTime.fromJSDate(newDateTime)
      .setZone("Asia/Kolkata")
      .toFormat("hh:mm a");

    // 🔹 Notify vendor
    const vendor = task.shopId;
    if (vendor?.fcmToken) {
      const notifTitle = "Booking Rescheduled";
      const notifBody = `Rescheduled by ${empName}\nCustomer: ${customerName}\nNew Date: ${formattedDate}\nNew Time: ${formattedTime}`;

      await Notification.create({
        shopID: vendor._id,
        title: notifTitle,
        body: notifBody,
      });

      await sendNotification({
        token: vendor.fcmToken,
        title: notifTitle,
        description: notifBody,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task rescheduled successfully and vendor notified.",
      data: {
        _id: task._id,
        empId: task.empId
          ? {
              _id: task.empId._id,
              firstName: task.empId.firstName,
              lastName: task.empId.lastName,
            }
          : null,
        shopId: task.shopId?._id || null,
        bookingId: task.bookingId?._id || null,
        isRescheduled: task.isRescheduled,
        date: formattedDate,
        time: formattedTime,
      },
    });
  } catch (error) {
    console.error("Error in rescheduleByEmp:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while rescheduling the task.",
      error: error.message,
    });
  }
};




//Approve Status By Emp
const ApproveStatus = async (req, res) => {
  try {
    const { empId, bookingId } = req.body;

    if (!empId || !bookingId) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: empId or bookingId",
      });
    }

    // ðŸ”¹ Step 1: Update assignment to Approved
    await Vendorassign.findOneAndUpdate(
      { empId, bookingId },
      { status: "Approved" },
      { new: true }
    );

    // ðŸ”¹ Step 2: Update booking status
    await Bookservice.findOneAndUpdate(
      { _id: bookingId },
      { status: "Approved" },
      { new: true }
    );

    // ðŸ”¹ Step 3: Use aggregation to fetch employee + booking + shop + customer details
    const details = await Vendorassign.aggregate([
      {
        $match: {
          empId: new mongoose.Types.ObjectId(empId),
          bookingId: new mongoose.Types.ObjectId(bookingId),
        },
      },

      // Join employee
      {
        $lookup: {
          from: "employees",
          localField: "empId",
          foreignField: "_id",
          as: "employee",
        },
      },
      { $unwind: { path: "$employee", preserveNullAndEmptyArrays: true } },

      // Join booking
      {
        $lookup: {
          from: "bookservices",
          localField: "bookingId",
          foreignField: "_id",
          as: "booking",
        },
      },
      { $unwind: { path: "$booking", preserveNullAndEmptyArrays: true } },

      // Join customer
      {
        $lookup: {
          from: "users",
          localField: "booking.userID",
          foreignField: "_id",
          as: "customer",
        },
      },
      { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } },

      // Join shop/freelancer
      {
        $lookup: {
          from: "freelancers",
          localField: "booking.shopID",
          foreignField: "_id",
          as: "shop",
        },
      },
      { $unwind: { path: "$shop", preserveNullAndEmptyArrays: true } },

      {
        $project: {
          bookingId: 1,
          status: 1,
          "employee._id": 1,
          "employee.firstName": 1,
          "employee.lastName": 1,
          "employee.fullName": 1,
          "customer.fullName": 1,
          "shop._id": 1,
          "shop.shopName": 1,
          "shop.fcmToken": 1,
        },
      },
    ]);

    if (!details.length) {
      return res.status(404).json({
        success: false,
        message: "No assignment/booking found after update.",
      });
    }

    const data = details[0];

    // ðŸ”¹ Names
    const customerName = data?.customer?.fullName || "Customer";
    const empName =
      data?.employee?.fullName ||
      `${data?.employee?.firstName || ""} ${data?.employee?.lastName || ""}`.trim() ||
      "Technician";

    // ðŸ”¹ Notification
    const notifTitle = "Task Approved";
    const notifBody = `${empName} approved the booking for ${customerName}.`;

    // Save notification for vendor
    if (data.shop?._id) {
      await Notification.create({
        shopID: data.shop._id,
        title: notifTitle,
        body: notifBody,
      });

      if (data.shop.fcmToken) {
        await sendNotification({
          token: data.shop.fcmToken,
          title: notifTitle,
          description: notifBody,
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: "Booking approved successfully and vendor notified.",
      data: {
        bookingId: data.bookingId,
        employee: empName,
        customer: customerName,
        shop: data.shop?.shopName || "",
        notification: {
          title: notifTitle,
          body: notifBody,
        },
      },
    });
  } catch (error) {
    console.error("ApproveStatus Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error updating status.",
      error: error.message,
    });
  }
};



//Decline Status By Emp
// const DeclineStatus = async (req, res) => {
//     try {
//         const { empId, bookingId } = req.body;



//         const updatedData = await Vendorassign.findOneAndUpdate(
//             { empId, bookingId },
//             { status: "Rejected" },
//             { new: true }
//         );

//         if (!updatedData) {
//             return res.status(400).json({
//                 success: false,
//                 message: "No matching record found for this employee and booking.",
//             });
//         }

//         return res.json({
//             success: true,
//             message: "Status updated to 'Decline' successfully.",
//             data: updatedData,
//         });

//     } catch (error) {
//         return res.status(500).json({
//             success: false,
//             message: "Error updating status.",
//             error: error.message,
//         });
//     }
// };




const DeclineStatus = async (req, res) => {
  try {
    const { empId, bookingId } = req.body;
    if (!empId || !bookingId) {
      return res.status(400).json({
        success: false,
        message: "empId and bookingId are required.",
      });
    }

    // 🔹 Find assignment that is not already rejected
    const assign = await Vendorassign.findOne({
      empId,
      bookingId,
      status: { $ne: "Rejected" },
    }).populate("empId", "firstName lastName fullName");

    // If already rejected or not found
    if (!assign) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found or already rejected.",
        isRejected: false, // ⛔ Already rejected or missing
      });
    }

    // 🔹 Mark as rejected
    assign.status = "Rejected";
    await assign.save();

    // 🔹 Set booking back to pending
    await Bookservice.findByIdAndUpdate(bookingId, {
      $set: { status: "Pending" },
    });

    // 🔹 Aggregation to get booking + customer + shop details
    const bookingAgg = await Bookservice.aggregate([
      { $match: { _id: new mongoose.Types.ObjectId(bookingId) } },
      {
        $lookup: {
          from: "users",
          localField: "userID",
          foreignField: "_id",
          as: "userInfo",
        },
      },
      {
        $lookup: {
          from: "freelancers",
          localField: "shopID",
          foreignField: "_id",
          as: "shopInfo",
        },
      },
      {
        $project: {
          customerName: { $arrayElemAt: ["$userInfo.fullName", 0] },
          shopID: { $arrayElemAt: ["$shopInfo._id", 0] },
          fcmToken: { $arrayElemAt: ["$shopInfo.fcmToken", 0] },
        },
      },
    ]);

    const booking = bookingAgg[0];
    const customerName = booking?.customerName || "Customer";
    const employeeName =
      assign.empId?.fullName ||
      `${assign.empId?.firstName || ""} ${assign.empId?.lastName || ""}`.trim() ||
      "Employee";

    const notifBody = `${employeeName} rejected the booking for ${customerName}. Booking is now pending.`;

    // 🔹 Save notification
    await Notification.create({
      shopID: booking?.shopID,
      title: "Task Rejected",
      body: notifBody,
    });

    // 🔹 Push notification
    if (booking?.fcmToken) {
      await sendNotification({
        token: booking.fcmToken,
        title: "Task Rejected",
        description: notifBody,
      });
    }

    // ✅ Return response with `isRejected: true`
    return res.json({
      success: true,
      message: notifBody,
      isRejected: true, // ✅ first-time rejection
      data: assign,
    });
  } catch (error) {
    console.error("DeclineStatus Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error rejecting task.",
      error: error.message,
      isRejected: false,
    });
  }
};





//Complete Status By Emp
const CompleteStatus = async (req, res) => {
    try {
        const { empId, bookingId } = req.body;



        const updatedData = await Vendorassign.findOneAndUpdate(
            { empId, bookingId },
            { status: "Completed" },
            { new: true }
        );

        if (!updatedData) {
            return res.status(400).json({
                success: false,
                message: "No matching record found for this employee and booking.",
            });
        }
          const booking = await Bookservice.findById(bookingId);
    if (booking) {
      const shopID = booking.shopID;
      const freelancer = await Freelancer.findById(shopID);

      await Notification.create({
        shopID,
        title: "Task Completed",
        body: `Employee has completed the task for booking.`,
      });

      if (freelancer?.fcmToken) {
        await sendNotification({
          token: freelancer.fcmToken,
          title: "Task Completed",
          description: `Employee has completed the task for booking.`,
        });
      }
    }


        return res.json({
            success: true,
            message: "Status updated to 'Complete' successfully.",
            data: updatedData,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error updating status.",
            error: error.message,
        });
    }
};

//Update Status
const updateStatus = async (req, res) => {
    try {

        const { empId, bookingId, status } = req.body;

        const updatedData = await Vendorassign.findOneAndUpdate(
            { empId, bookingId },
            { status },
            { new: true }
        );

        if (!updatedData) {
            return res.status(400).json({
                success: false,
                message: "No matching record found for this employee and booking.",
            });
        }

        return res.json({
            success: true,
            message: "Status updated successfully.",
            data: updatedData,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error updating status.",
            error: error.message,
        });
    }
};

//Vendor Assign Task to Self
const vendorassignTasktoself = async (req, res) => {
    try {
        if (!req.user || !req.user._id) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized: User not found.",
            });
        }

        const shopID = req.user._id;
        const { _id } = req.body;

        const shop = await Freelancer.findById(shopID);
        if (!shop) {
            return res.status(400).json({
                success: false,
                message: "Shop not found.",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(_id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID format.",
            });
        }

        const updatedTask = await Bookservice.findOneAndUpdate(
            { _id, shopID },
            { $set: { status: "Approved" } },
            { new: true }
        );

        if (!updatedTask) {
            return res.status(400).json({
                success: false,
                message: "Task not found or does not belong to this shop.",
            });
        }

        res.json({
            success: true,
            message: "Task status updated to 'Approved' successfully.",
        });

    } catch (error) {
        console.error("Error in vendorassignTasktoself:", error);
        return res.status(500).json({
            success: false,
            message: "Error updating task status.",
            error: error.message,
        });
    }
};

const moment = require("moment");

const getRejectedTaskCountByVendor = async (req, res) => {
  try {
    const { shopID } = req.params;
    const { filterType } = req.query; // e.g., 'day', 'week', 'month', 'year'

    if (!shopID) {
      return res.status(400).json({
        success: false,
        message: "shopID is required",
      });
    }

    let dateFilter = {};

    if (filterType) {
      let startDate;

      switch (filterType) {
        case "day":
          startDate = moment().subtract(1, "day").startOf("day");
          break;
        case "week":
          startDate = moment().subtract(1, "week").startOf("week");
          break;
        case "month":
          startDate = moment().subtract(1, "month").startOf("month");
          break;
        case "year":
          startDate = moment().subtract(1, "year").startOf("year");
          break;
        default:
          return res.status(400).json({
            success: false,
            message: "Invalid filterType. Use day, week, month, or year.",
          });
      }

      dateFilter = {
        createdAt: {
          $gte: startDate.toDate(),
          $lte: moment().endOf("day").toDate(),
        },
      };
    }

    const rejectedCount = await Bookservice.countDocuments({
      shopID,
      status: "Rejected",
      ...dateFilter,
    });

    return res.status(200).json({
      success: true,
      message: "Rejected task count fetched",
      rejectedCount,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error while fetching rejected count",
      error: error.message,
    });
  }
};

//Decline Status By Emp
const rejectbyself = async (req, res) => {
    try {
        if (!req.user || !req.user._id) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized: User not found.",
            });
        }

        const shopID = req.user._id;
        const { _id } = req.body;

        if (!mongoose.Types.ObjectId.isValid(_id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID format.",
            });
        }

        const updatedData = await Bookservice.findOneAndUpdate(
            { shopID, _id },
            { $set: { status: "Rejected" } },
            { new: true }
        );

        if (!updatedData) {
            return res.status(400).json({
                success: false,
                message: "No record found for this shop and booking.",
            });
        }

        res.json({
            success: true,
            message: "Status updated to 'Rejected' successfully.",
        });

    } catch (error) {
        console.error("Error in reject By Self:", error);
        return res.status(500).json({
            success: false,
            message: "Error updating status.",
            error: error.message,
        });
    }
};

//Employee Completed Task 
const CompletedbyEmp = async (req, res) => {
  try {
    const { shopId, assignedDate } = req.body;

    if (!shopId || !mongoose.Types.ObjectId.isValid(shopId)) {
      return res.status(400).json({
        success: false,
        message: "Valid shopId is required",
      });
    }

    const filter = {
      shopID: shopId,
      status: "Completed",
    };

    // Ã¢Å“â€¦ Optional filter by date if provided
    if (assignedDate) {
      const start = new Date(assignedDate);
      start.setHours(0, 0, 0, 0);

      const end = new Date(assignedDate);
      end.setHours(23, 59, 59, 999);

      filter.completedAt = { $gte: start, $lte: end };
    }

    const completedBookings = await Bookservice.find(filter)
      .populate({
        path: "userID",
        select: "fullName mobile address city pincode",
      })
      .populate({
        path: "shopID",
        select: "firstName lastName shopName mobile email address city area pincode registerAs",
      })
      .populate({
        path: "serviceID.service",
        model: "Service",
        select: "serviceName price category",
      })
      .select("+completedAt")
      .lean();

    const completedTasksCount = completedBookings.length;

    const completedTasksTotalEarning = completedBookings.reduce((total, booking) => {
      const serviceTotal = (booking.serviceID || []).reduce((sum, item) => {
        return sum + (item.subtotal || 0);
      }, 0);
      return total + serviceTotal;
    }, 0);

    return res.status(200).json({
      success: true,
      message: "Completed bookings fetched successfully.",
      completedTasksCount,
      completedTasksTotalEarning,
      data: completedBookings,
    });
  } catch (error) {
    console.error("getCompletedTasksByShop error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


const taskCompletedByEmpGroupedByDate = async (req, res) => {
  try {
    const { empId } = req.body;

    if (!empId || !mongoose.Types.ObjectId.isValid(empId)) {
      return res.status(400).json({
        success: false,
        message: "Valid empId is required",
      });
    }

    // Step 1: Get all assigned bookings for employee
    let assignments = await Vendorassign.find({ empId })
      .sort({ createdAt: -1 })
      .populate({
        path: "bookingId",
        model: "Bookservice",
        select: "bookingNumber userID completedSnapshot status createdAt date time updatedAt",
        populate: {
          path: "userID",
          model: "User",
          select: "fullName mobile address city pincode",
        },
      })
      .lean();

    // Step 2: Remove duplicate bookings
    const seenBookingIds = new Set();
    assignments = assignments.filter((a) => {
      const bid = a.bookingId?._id?.toString();
      if (!bid || seenBookingIds.has(bid)) return false;
      seenBookingIds.add(bid);
      return true;
    });

    // Step 3: Collect completed invoices
    const bookingIds = assignments.map((a) => a.bookingId?._id).filter(Boolean);
    const completedInvoices = await Invoice.find({
      bookID: { $in: bookingIds },
      status: "Completed",
    })
      .select("bookID")
      .lean();

    const completedBookingIdSet = new Set(completedInvoices.map((inv) => inv.bookID.toString()));

    // Step 4: Earnings grouped by date (only frozen snapshot)
    const earningsByDate = {};
    let totalEarning = 0;
    let totalCompletedTasks = 0;

    for (const item of assignments) {
      const booking = item.bookingId;
      if (!booking || !completedBookingIdSet.has(booking._id.toString())) continue;

      const snapshot = booking.completedSnapshot;
      if (!snapshot || !snapshot.isFinal || !snapshot.services?.length) continue;

      const taskDate = booking.date
        ? DateTime.fromJSDate(booking.date).setZone("Asia/Kolkata").toFormat("yyyy-MM-dd")
        : DateTime.fromJSDate(booking.updatedAt).setZone("Asia/Kolkata").toFormat("yyyy-MM-dd");

      const taskEarning = snapshot.amount || 0;

      if (!earningsByDate[taskDate]) {
        earningsByDate[taskDate] = { tasks: 0, earning: 0, bookings: [] };
      }

      earningsByDate[taskDate].tasks += 1;
      earningsByDate[taskDate].earning += taskEarning;

      // Add booking details with frozen services
      earningsByDate[taskDate].bookings.push({
        bookingId: booking._id,
        bookingNumber: booking.bookingNumber,
        user: booking.userID,
        services: snapshot.services, // ✅ frozen services
        amount: snapshot.amount,
        frozenAt: snapshot.frozenAt,
      });

      totalCompletedTasks += 1;
      totalEarning += taskEarning;
    }

    return res.status(200).json({
      success: true,
      message: "Completed tasks with frozen snapshot fetched successfully.",
      totalCompletedTasks,
      totalEarning,
      earningsByDate,
    });
  } catch (error) {
    console.error("Error in taskCompletedByEmpGroupedByDate:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};




module.exports = { vendorassignTask, updateUserByBookingId, taskCompletedByEmpGroupedByDate,taskGetemp,getRejectedTaskCountByVendor, Getempdata , ApproveStatus, DeclineStatus, CompleteStatus, updateStatus, vendorassignTasktoself, rejectbyself, CompletedbyEmp, rescheduleByEmp };
