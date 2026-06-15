const { default: mongoose } = require('mongoose');
const { Bookservice } = require('../model/bookservice.model.js');
const { Ratecard } = require("../model/ratecard.model.js");
const { Service } = require("../model/service.model.js");
const Notification = require("../model/notification.model.js");
const {Freelancer} = require("../model/freelancer.model.js");
const { sendNotificationvender ,sendNotification  } = require("../utils/Notification.js");
const Vendorassign  = require("../model/vendorassign.model.js");
const { DateTime } = require("luxon");
const {User} = require("../model/user.model.js"); 

//User Booking
const book = async (req, res) => {
  try {
    const { userID, shopID, serviceID, description = "" } = req.body;

    // 🔹 Basic validation
    if (!userID || !shopID || !Array.isArray(serviceID) || serviceID.length === 0) {
      return res.status(400).json({
        success: false,
        message: "userID, shopID, and at least one service are required."
      });
    }

    // 🔹 Normalize services
    const formattedServices = serviceID
      .map(item => {
        if (typeof item === "string") return { service: item, quantity: 1 };
        const service = item.service || item._id || null;
        const quantity = item.quantity && item.quantity > 0 ? item.quantity : 1;
        return { service, quantity };
      })
      .filter(item => item.service);

    if (formattedServices.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid services provided."
      });
    }

    // 🔹 Create booking record
    const booking = await Bookservice.create({
      userID,
      shopID,
      serviceID: formattedServices,
      description,
      status: "Pending"
    });

    // 🔹 Fetch user + service details
    const [user, serviceDetails] = await Promise.all([
      User.findById(userID).select("fullName"),
      Service.find({ _id: { $in: formattedServices.map(s => s.service) } })
        .select("serviceName price category")
    ]);

    // 🔹 Attach price + subtotal
    const servicesWithPrice = formattedServices.map(item => {
      const svc = serviceDetails.find(s => s._id.toString() === item.service.toString());
      const price = svc?.price || 0;
      const subtotal = price * item.quantity;
      return {
        serviceId: svc?._id || item.service,
        serviceName: svc?.serviceName || "Unknown Service",
        category: svc?.category || null,
        price,
        quantity: item.quantity,
        subtotal
      };
    });

    // 🔹 Notification content
    const customerName = user?.fullName || "Customer";
    const serviceNames = servicesWithPrice.map(s => s.serviceName).join(", ");
    const notificationMessage = `New booking from ${customerName} for ${serviceNames}`;

    // 🔹 Fetch freelancer and send notification
    const freelancer = await Freelancer.findById(shopID).select("fcmToken");

    if (freelancer?.fcmToken) {
      await sendNotification({
        token: freelancer.fcmToken,
        title: "New Booking",
        description: notificationMessage,
        freelancerId: shopID
      });

      await Notification.create({
        recipientType: "freelancer",
        recipientId: shopID,
        userId: userID,
        bookingId: booking._id,
        title: "New Booking",
        body: notificationMessage,
        status: "sent"
      });
    } else {
      await Notification.create({
        recipientType: "freelancer",
        recipientId: shopID,
        userId: userID,
        bookingId: booking._id,
        title: "New Booking",
        body: notificationMessage,
        status: "no_token"
      });
    }

    // 🔹 Final response
    return res.status(201).json({
      success: true,
      message: "Booking created successfully.",
      data: {
        bookingId: booking._id,
        user: { id: userID, fullName: customerName },
        shopId: shopID,
        description,
        status: "Pending",
        services: servicesWithPrice,
        totalAmount: servicesWithPrice.reduce((sum, s) => sum + s.subtotal, 0),
        notification: { sent: !!freelancer?.fcmToken, message: notificationMessage }
      }
    });

  } catch (err) {
    console.error("Booking error:", err);
    return res.status(500).json({
      success: false,
      message: "Server error while creating booking.",
      error: process.env.NODE_ENV === "development" ? err.message : undefined
    });
  }
};



//All Booking Find
// const getBookservice = async (req, res) => {
//     try {
//         const getBook = await Bookservice.find({}).populate('userID')
//         if (getBook) {
//             return res.json({
//                 succeess: true,
//                 message: 'Data find',
//                 data: getBook
//             })
//         }
//     } catch (error) {
//         return res.json({
//             succeess: false,
//             message: "Error in code.",
//             error: error.message
//         })
//     }
// }

const getBookservice = async (req, res) => {
  try {
    const getBook = await Bookservice.find({})
      .populate({
        path: "userID",
        select: "fullName city mobile address pincode"  // Added address, pincode here
      })
      .populate({
        path: "shopID",
        select: "firstName lastName shopName address pincode",  // Added address, pincode here
      })
      .populate({
        path: "serviceID.service",
        model: "Service",
        select: "serviceName price category",
        populate: {
          path: "category",
          model: "Category",
          select: "categoryName"
        },
      });

    const vendorIdMap = {};
    let currentId = 1;

    for (const booking of getBook) {
      const shopId = booking?.shopID?._id?.toString();
      if (shopId && !vendorIdMap[shopId]) {
        vendorIdMap[shopId] = currentId++;
      }
    }

    const result = getBook.map((booking) => {
      const shopId = booking?.shopID?._id?.toString();
      const staticVendorId = vendorIdMap[shopId] || null;

      const services = (booking?.serviceID || []).map((svc) => {
        const serviceObj = svc?.service || {};
        const categoryObj = serviceObj.category || {};

        const price = Number(serviceObj.price || 0);
        const quantity = Number(svc.quantity || 1);
        const subtotal = price * quantity;

        return {
          serviceId: serviceObj._id || null,
          serviceName: serviceObj.serviceName || "Unknown Service",
          categoryName: categoryObj.categoryName || null,
          price,
          quantity,
          subtotal
        };
      });

      const fullName = booking?.shopID ? `${booking.shopID.firstName || ""} ${booking.shopID.lastName || ""}`.trim() : null;

      return {
        _id: booking?._id,
        user: {
          id: booking?.userID?._id || null,
          fullName: booking?.userID?.fullName || null,
          city: booking?.userID?.city || null,
          mobileNumber: booking?.userID?.mobile || null,
          address: booking?.userID?.address || null,
          pincode: booking?.userID?.pincode || null,
        },
        shop: {
          ...booking?.shopID,
          address: booking?.shopID?.address || null,
          pincode: booking?.shopID?.pincode || null,
        },
        staticVendorId,
        shopName: booking?.shopID?.shopName || "N/A",
        services,
        description: booking?.description || "",
        status: booking?.status || "N/A",
        completedBy: booking?.status === "Completed" ? fullName : null,
        AssignedBy: booking?.status === "Assigned" ? fullName : null,
        RejectedBy: booking?.status === "Rejected" ? fullName : null,
        ApprovedBy: booking?.status === "Approved" ? fullName : null,
        createdAt: booking?.createdAt,
        updatedAt: booking?.updatedAt,
      };
    });

    return res.json({
      success: true,
      message: "Data fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Error fetching bookings:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching bookings.",
      error: error.message,
    });
  }
};


const getAllBookedCityNames = async (req, res) => {
  try {
    const cities = await Bookservice.aggregate([
      {
        $match: {
          cityName: { $ne: null, $ne: "" },
        },
      },
      {
        $group: {
          _id: "$cityName",
        },
      },
      {
        $project: {
          _id: 0,
          cityName: "$_id",
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      message: "Unique city names fetched from bookings",
      data: cities,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch cities from bookings",
      error: error.message,
    });
  }
};


//By service ID Booking Get
const getBookingservicebyShop = async (req, res) => {
    try {
        const { serviceID } = req.body;

        if (!serviceID || !mongoose.Types.ObjectId.isValid(serviceID)) {
            return res.status(400).json({ success: false, message: "Valid serviceID is required." });
        }

        const serviceObjectId = new mongoose.Types.ObjectId(serviceID);

        const isInRatecards = await Ratecard.exists({ _id: serviceObjectId });
        const isInServices = await Service.exists({ _id: serviceObjectId });

        if (!isInRatecards && !isInServices) {
            return res.status(400).json({ success: false, message: "serviceID not found in Ratecards or Services." });
        }

        let populateOptions = [];
        if (isInRatecards) {
            populateOptions.push({ path: "serviceID", model: "Ratecard" });
        } else if (isInServices) {
            populateOptions.push({ path: "serviceID", model: "Service" });
        }

        const data = await Bookservice.find({ serviceID: serviceObjectId })
            .sort({ bookingNumber: 1 }) // Optional: sort by booking number
            .populate(populateOptions)
            .populate("userID");

        if (!data || data.length === 0) {
            return res.status(400).json({ success: false, message: "No bookings found for this serviceID." });
        }

        return res.status(200).json({ success: true, data });

    } catch (error) {
        console.error("Error in getBookingservicebyShop:", error);
        return res.status(500).json({
            success: false,
            message: "Error in code.",
            error: error.message
        });
    }
};

//Booking find by Shop
// const getBookingbyshop = async (req, res) => {
//     try {
//         const shopId = req.user._id;

//         let bookings = await Bookservice.find({ shopID: shopId })
//             .populate({
//                 path: "userID",
//                 select: "fullName mobile address city -_id",
//                 populate: {
//                     path: "city",
//                     select: "cityName"
//                 }
//             })
//             .lean();

//             for (let booking of bookings) {
//                 await Bookservice.populate(booking, {
//                     path: "serviceID",
//                     select: "serviceName price"
//                 });

//                 const assignment = await Vendorassign.findOne({ bookingId: booking._id }).populate({
//                     path: "empId",
//                     select: "firstName lastName"
//                 }).lean();

//                 if (assignment && assignment.empId) {
//                     booking.assignedEmployee = `${assignment.empId.firstName} ${assignment.empId.lastName}`;
//                 } else {
//                     booking.assignedEmployee = null;
//                 }

//                 // âœ… Override status if assignment is Rejected
//                 if (assignment && assignment.status === "Rejected") {
//                     booking.status = "Pending";
//                 }
//             }


//         // Final response mapping
//         bookings = bookings.map(({ _id, userID, serviceID, description, status, createdAt, assignedEmployee }) => {
//             return {
//                 _id,
//                 user: userID,
//                 service: serviceID,
//                 description,
//                 status,
//                 assignedEmployee,
//                 date: createdAt,
//             };
//         });

//         res.json({
//             success: true,
//             message: "Booking list fetched successfully.",
//             data: bookings,
//         });

//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: "Something went wrong.",
//             error: error.message,
//         });
//     }
// };

// const getBookingbyshop = async (req, res) => {
//     try {
//         const shopId = req.user._id;

//         let bookings = await Bookservice.find({ shopID: shopId })
//             .populate({
//                 path: "userID",
//                 select: "fullName mobile address city -_id",
//                 populate: {
//                     path: "city",
//                     select: "cityName"
//                 }
//             })
//             .lean();

//         for (let booking of bookings) {
//             await Bookservice.populate(booking, {
//                 path: "serviceID",
//                 select: "serviceName price"
//             });

//             const assignment = await Vendorassign.findOne({ bookingId: booking._id }).populate({
//                 path: "empId",
//                 select: "firstName lastName"
//             }).lean();

//             if (assignment && assignment.empId) {
//                 // âœ… Fix this template literal
//                 booking.assignedEmployee = `${assignment.empId.firstName} ${assignment.empId.lastName}`;
//             } else {
//                 booking.assignedEmployee = null;
//             }

//             // âœ… Override status to "Pending" if assignment was rejected
//             if (assignment && assignment.status === "Rejected") {
//                 booking.status = "Pending";
//             }
//         }

//         // Final formatting
//         bookings = bookings.map(({ _id, userID, serviceID, description, status, createdAt, assignedEmployee }) => {
//             return {
//                 _id,
//                 user: userID,
//                 service: serviceID,
//                 description,
//                 status,
//                 assignedEmployee,
//                 date: createdAt,
//             };
//         });

//         res.json({
//             success: true,
//             message: "Booking list fetched successfully.",
//             data: bookings,
//         });

//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: "Something went wrong.",
//             error: error.message,
//         });
//     }
// };

const getBookingbyshop = async (req, res) => {
  try {
    const shopId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(shopId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shop ID",
      });
    }

    // -----------------------------
    // Aggregate bookings with services + ratecards
    // -----------------------------
    const bookings = await Bookservice.aggregate([
      { $match: { shopID: new mongoose.Types.ObjectId(shopId) } },

      // populate user
      {
        $lookup: {
          from: "users",
          localField: "userID",
          foreignField: "_id",
          as: "userInfo",
        },
      },
      { $unwind: { path: "$userInfo", preserveNullAndEmptyArrays: true } },

      // unwind services
      { $unwind: { path: "$serviceID", preserveNullAndEmptyArrays: true } },

      // lookup from Service
      {
        $lookup: {
          from: "services",
          localField: "serviceID.service",
          foreignField: "_id",
          as: "serviceInfo",
        },
      },

      // lookup from Ratecard
      {
        $lookup: {
          from: "ratecards",
          localField: "serviceID.service",
          foreignField: "_id",
          as: "ratecardInfo",
        },
      },

      // merge fields
      {
        $addFields: {
          "serviceID.details": {
            $cond: [
              { $gt: [{ $size: "$serviceInfo" }, 0] },
              { $arrayElemAt: ["$serviceInfo", 0] },
              { $arrayElemAt: ["$ratecardInfo", 0] },
            ],
          },
          "serviceID.serviceName": {
            $cond: [
              { $gt: [{ $size: "$serviceInfo" }, 0] },
              { $arrayElemAt: ["$serviceInfo.serviceName", 0] },
              { $arrayElemAt: ["$ratecardInfo.rateCardName", 0] },
            ],
          },
          "serviceID.price": {
            $cond: [
              { $gt: [{ $size: "$serviceInfo" }, 0] },
              { $toDouble: { $arrayElemAt: ["$serviceInfo.price", 0] } },
              { $toDouble: { $arrayElemAt: ["$ratecardInfo.ServiceCharge", 0] } },
            ],
          },
          "serviceID.subtotal": {
            $multiply: [
              { $toDouble: "$serviceID.quantity" },
              {
                $cond: [
                  { $gt: [{ $size: "$serviceInfo" }, 0] },
                  { $toDouble: { $arrayElemAt: ["$serviceInfo.price", 0] } },
                  { $toDouble: { $arrayElemAt: ["$ratecardInfo.ServiceCharge", 0] } },
                ],
              },
            ],
          },
        },
      },

      // clean extra
      { $project: { serviceInfo: 0, ratecardInfo: 0 } },

      // group back services
      {
        $group: {
          _id: "$_id",
          doc: { $first: "$$ROOT" },
          services: { $push: "$serviceID" },
        },
      },
      {
        $replaceRoot: {
          newRoot: {
            $mergeObjects: ["$doc", { serviceID: "$services" }],
          },
        },
      },

      // add total amount
      {
        $addFields: {
          amount: { $sum: "$serviceID.subtotal" },
        },
      },
    ]);

    // -----------------------------
    // Attach assignments (reschedule info comes from here)
    // -----------------------------
    const bookingIds = bookings.map((b) => b._id);
    const assignments = await Vendorassign.find({
      bookingId: { $in: bookingIds },
    })
      .populate("empId", "firstName lastName")
      .lean();

    const assignmentMap = new Map();
    assignments.forEach((assign) => {
      assignmentMap.set(assign.bookingId.toString(), assign);
    });

    // -----------------------------
    // Format final response
    // -----------------------------
    const formattedBookings = bookings.map((booking) => {
      const assign = assignmentMap.get(booking._id.toString());
      let assignedEmployee = null;
      let status = booking.status;
      let isRescheduled = false;

      // ✅ Always use the original booking date
      const sourceDate = booking.date || booking.createdAt; // <-- original booking date

      // Optional: keep rescheduled info separately
      const rescheduledDate = assign?.isRescheduled && assign.date ? assign.date : null;

      if (assign) {
        if (assign.empId) {
          assignedEmployee = `${assign.empId.firstName} ${assign.empId.lastName}`;
        }
        status = assign.status === "Rejected" ? "Pending" : booking.status;
        isRescheduled = assign.isRescheduled || false;
      }

      let formattedDate = "Not set";
      let formattedTime = "Not set";
      if (sourceDate) {
        const dt = DateTime.fromJSDate(new Date(sourceDate)).setZone("Asia/Kolkata");
        formattedDate = dt.toFormat("yyyy-MM-dd");
        formattedTime = dt.toFormat("hh:mm a");
      }

      let formattedRescheduleDate = null;
      if (rescheduledDate) {
        const dt = DateTime.fromJSDate(new Date(rescheduledDate)).setZone("Asia/Kolkata");
        formattedRescheduleDate = dt.toFormat("yyyy-MM-dd hh:mm a");
      }

      return {
        _id: booking._id,
        bookingNumber: booking.bookingNumber || "N/A",
        isRescheduled,
        assignedEmployee,
        status,
        booking: {
          user: booking.userInfo
            ? {
                fullName: booking.userInfo.fullName,
                mobile: booking.userInfo.mobile,
                address: booking.userInfo.address,
                city: booking.userInfo.city,
                pincode: booking.userInfo.pincode,
              }
            : null,
          services: booking.serviceID || [],
          description: booking.description || "",
          date: formattedDate,              // original booking date
          time: formattedTime,
          rescheduledDate: formattedRescheduleDate, // optional
        },
        amount: booking.amount || 0,
      };
    });

    return res.json({
      success: true,
      message: "Booking list fetched successfully.",
      data: formattedBookings,
    });
  } catch (error) {
    console.error("Error in getBookingbyshop:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

//getBooking Details By User for Admin
const userGetbookforAdmin = async (req, res) => {
    try {
        const userID = req.body.userID;

        if (!userID) {
            return res.json({
                success: false,
                message: "userId is required",
            });
        }

        const data = await Bookservice.find({ userID: userID })
            .populate('userID')
            .populate('shopID')
            .populate('serviceID');


        if (!data || data.length === 0) {
            return res.json({
                success: false,
                message: "No bookings found for this user.",
            });
        }

        res.json({
            success: true,
            message: "Bookings fetched successfully.",
            data
        });

    } catch (error) {
        return res.json({
            success: false,
            message: "Error in code.",
            error: error.message
        });
    }
};

//completed list 

const {DirectInvoice} = require('../model/DirectInvoice.model.js'); // adjust the path if needed

function deepFreeze(object) {
  Object.freeze(object);
  Object.getOwnPropertyNames(object).forEach((prop) => {
    if (
      object[prop] !== null &&
      (typeof object[prop] === "object" || typeof object[prop] === "function") &&
      !Object.isFrozen(object[prop])
    ) {
      deepFreeze(object[prop]);
    }
  });
  return object;
}

// const completedList = async (req, res) => {
//   try {
//     const { shopID } = req.body;

//     if (!shopID || !mongoose.Types.ObjectId.isValid(shopID)) {
//       return res
//         .status(400)
//         .json({ success: false, message: "Valid shopID is required." });
//     }

//     // Fetch completed bookings for shop
//     const bookings = await Bookservice.find({ shopID, status: "Completed" })
//       .populate("userID")
//       .populate("shopID")
//       .lean();

//     const enrichedBookings = await Promise.all(
//       bookings.map(async (booking) => {
//         // ✅ If completedSnapshot already exists, use it directly (immutable billing)
//         if (
//           booking.completedSnapshot &&
//           booking.completedSnapshot.serviceID?.length
//         ) {
//           return {
//             ...booking,
//             serviceID: booking.completedSnapshot.serviceID,
//             amount: booking.completedSnapshot.amount,
//           };
//         }

//         // ⚠️ No snapshot yet: create one now
//         let totalAmount = 0;

//         const enrichedServices = await Promise.all(
//           booking.serviceID.map(async (item) => {
//             let serviceName = "";
//             let price = 0;

//             // Try to fetch from Service model
//             const service = await Service.findById(item.service).lean();
//             if (service) {
//               serviceName = service.serviceName || "Unnamed Service";
//               price = parseFloat(service.price || 0);
//             } else {
//               // Else try Ratecard model
//               const ratecard = await Ratecard.findById(item.service).lean();
//               if (ratecard) {
//                 serviceName = ratecard.rateCardName || "Unnamed Ratecard";
//                 price = parseFloat(ratecard.ServiceCharge || 0);
//               }
//             }

//             const quantity = item.quantity || 1;
//             const subtotal = quantity * price;
//             totalAmount += subtotal;

//             return {
//               ...item,
//               serviceName,
//               price,
//               subtotal,
//             };
//           })
//         );

//         const completedSnapshot = {
//           serviceID: enrichedServices,
//           amount: totalAmount,
//           userID: booking.userID,
//           shopID: booking.shopID,
//           status: booking.status,
//           date: booking.date,
//           time: booking.time,
//           description: booking.description,
//           cityID: booking.cityID,
//           cityName: booking.cityName,
//         };

//         // 💾 Save snapshot ONLY ONCE
//         await Bookservice.findByIdAndUpdate(booking._id, { completedSnapshot });

//         return {
//           ...booking,
//           serviceID: enrichedServices,
//           amount: totalAmount,
//         };
//       })
//     );

//     return res.status(200).json({
//       success: true,
//       message: "Completed bookings fetched successfully (snapshots preserved).",
//       data: enrichedBookings,
//     });
//   } catch (error) {
//     console.error("completedList error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Server error",
//       error: error.message,
//     });
//   }
// };

 



const {Category} = require("../model/category.model.js");
const { v4: uuidv4 } = require("uuid");

const completedList = async (req, res) => {
  try {
    const { shopID } = req.body;

    if (!shopID || !mongoose.Types.ObjectId.isValid(shopID)) {
      return res.status(400).json({
        success: false,
        message: "Valid shopID is required.",
      });
    }

    // 1️⃣ Fetch completed bookings
    const bookings = await Bookservice.find({
      shopID,
      status: "Completed",
    })
      .populate("userID", "fullName mobile address city pincode")
      .lean();

    if (!bookings || bookings.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No completed bookings found",
      });
    }

    // 2️⃣ Collect all service & ratecard IDs
    const allServiceIds = bookings.flatMap((b) =>
      (b.serviceID || []).map(
        (s) => s.service?.toString() || s.ratecard?.toString()
      )
    );

    // Fetch services & ratecards
    const [services, ratecards] = await Promise.all([
      Service.find({ _id: { $in: allServiceIds } })
        .select("serviceName price category description")
        .lean(),
      Ratecard.find({ _id: { $in: allServiceIds } })
        .select("rateCardName Description ServiceCharge category")
        .lean(),
    ]);

    // Fetch categories
    const categoryIds = [
      ...new Set(
        [
          ...services.map((s) => s.category?.toString()),
          ...ratecards.map((r) => r.category?.toString()),
        ].filter(Boolean)
      ),
    ];
    const categories = await Category.find({ _id: { $in: categoryIds } })
      .select("categoryName")
      .lean();

    // Maps for quick lookup
    const serviceMap = {};
    services.forEach((s) => (serviceMap[s._id.toString()] = s));

    const ratecardMap = {};
    ratecards.forEach((r) => (ratecardMap[r._id.toString()] = r));

    const categoryMap = {};
    categories.forEach((c) => (categoryMap[c._id.toString()] = c.categoryName));

    // 3️⃣ Format bookings with snapshot
    const formattedBookings = [];

    for (const booking of bookings) {
      let serviceTotal = 0;
      let servicesFormatted = [];
      let isFrozen = false;

      if (
        booking.completedSnapshot?.services?.length &&
        booking.completedSnapshot.isFinal
      ) {
        // ✅ Use frozen snapshot exactly as stored
        servicesFormatted = booking.completedSnapshot.services.map((svc) => {
          const { serviceId, ...rest } = svc; // Remove serviceId
          return {
            ...rest,
            isFinal: true,
            category: svc.category
              ? {
                  _id: svc.category._id || svc.category,
                  name:
                    categoryMap[svc.category._id?.toString()] ||
                    svc.category.name ||
                    null,
                }
              : null,
          };
        });
        serviceTotal = booking.completedSnapshot.amount || 0;
        isFrozen = true;
      } else {
        // ❌ Build snapshot dynamically
        const tempServices = (booking.serviceID || []).map((svc) => {
          const id = svc.service?.toString() || svc.ratecard?.toString();
          const qty = Number(svc.quantity || 1);

          const service = serviceMap[id];
          const ratecard = ratecardMap[id];

          let serviceName = "Deleted Service";
          let price = 0;
          let categoryId = null;
          let description = "";
          let type = "Deleted";

          if (service) {
            serviceName = service.serviceName;
            price = Number(service.price || 0);
            categoryId = service.category?.toString() || null;
            description = service.description || "";
            type = "Service";
          } else if (ratecard) {
            serviceName =
              ratecard.rateCardName || ratecard.Description || "Ratecard";
            price = Number(ratecard.ServiceCharge || 0);
            categoryId = ratecard.category?.toString() || null;
            description = ratecard.Description || "";
            type = "Ratecard";
          }

          const subtotal = price * qty;
          serviceTotal += subtotal;

          return {
            uuid: uuidv4(),
            serviceName,
            description,
            price,
            quantity: qty,
            subtotal,
            category: categoryId
              ? { _id: categoryId, name: categoryMap[categoryId] || null }
              : null,
            type,
            isLocked: true,
            isFinal: true,
          };
        });

        // Make services unique by serviceName
        const uniqueServicesMap = new Map();
        tempServices.forEach((svc) => {
          const key = svc.serviceName; // unique by name instead of ID
          if (!uniqueServicesMap.has(key)) {
            uniqueServicesMap.set(key, svc);
          }
        });
        servicesFormatted = Array.from(uniqueServicesMap.values());

        // 🔒 Freeze snapshot in DB
        await Bookservice.findByIdAndUpdate(
          booking._id,
          {
            $set: {
              "completedSnapshot.services": servicesFormatted,
              "completedSnapshot.amount": serviceTotal,
              "completedSnapshot.frozenAt": new Date(),
              "completedSnapshot.isFinal": true,
            },
          },
          { new: true }
        );

        isFrozen = true;
      }

      // Date + Time formatting
      const sourceDate = booking.date || booking.createdAt;
      const dt = sourceDate
        ? DateTime.fromJSDate(new Date(sourceDate)).setZone("Asia/Kolkata")
        : null;

      const formattedTime = dt ? dt.toFormat("hh:mm a") : "Not set";

      const completedOnDate =
        booking.status === "Completed"
          ? DateTime.fromJSDate(booking.updatedAt)
              .setZone("Asia/Kolkata")
              .toFormat("yyyy-MM-dd")
          : null;

      formattedBookings.push({
        _id: booking._id,
        bookingNumber: booking.bookingNumber || "N/A",
        amount: serviceTotal,
        booking: {
          user: booking.userID || null,
          services: servicesFormatted, // ✅ no serviceId
          description: booking.description || "",
          date: completedOnDate,
          time: formattedTime,
        },
        status: booking.status,
        isFrozen,
        completedOnDate,
      });
    }

    const totalCompletedTasks = formattedBookings.length;
    const completedEarnings = formattedBookings.reduce(
      (sum, b) => sum + (b.amount || 0),
      0
    );

    return res.status(200).json({
      success: true,
      message: "Completed bookings fetched successfully",
      totalCompletedTasks,
      completedEarnings,
      data: formattedBookings,
    });
  } catch (error) {
    console.error("completedList error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



// const completedSummary = async (req, res) => {

const completedSummary = async (req, res) => {
  try {
    const { shopID } = req.body;

    if (!shopID) {
      return res.status(400).json({
        success: false,
        message: "Shop ID is required.",
      });
    }

    // 🟢 Fetch completed bookings sorted by createdAt
    let completedBookings = await Bookservice.find({
      shopID,
      status: "Completed",
    })
      .populate("userID shopID serviceID.service")
      .sort({ createdAt: 1 })
      .lean();

    // 🧾 Assign invoice numbers (starting from 2)
    let invoiceCounter = 2;
    completedBookings = completedBookings.map((booking) => ({
      ...booking,
      invoiceNumber: invoiceCounter++,
    }));

    // ✅ Total price of all bookings
    const totalPrice = completedBookings.reduce((sum, booking) => {
      const bookingTotal = (booking.serviceID || []).reduce((serviceSum, item) => {
        const price = Number(item?.service?.price) || 0;
        const quantity = Number(item?.quantity) || 1;
        return serviceSum + price * quantity;
      }, 0);

      return sum + bookingTotal;
    }, 0);

    // ✅ Total number of completed tasks (1 task = 1 booking)
    const totalTasks = completedBookings.length;

    // ✅ Count total quantity completed per service
    const serviceCountMap = {};
    completedBookings.forEach((booking) => {
      (booking.serviceID || []).forEach((item) => {
        const serviceId = item?.service?._id?.toString();
        const serviceName = item?.service?.name || "Unknown Service";
        const quantity = Number(item?.quantity) || 1;

        if (serviceId) {
          if (!serviceCountMap[serviceId]) {
            serviceCountMap[serviceId] = {
              serviceId,
              serviceName,
              totalCompleted: 0,
            };
          }
          serviceCountMap[serviceId].totalCompleted += quantity;
        }
      });
    });

    const completedServiceSummary = Object.values(serviceCountMap);

    // ✅ Ongoing bookings
    const onGoingCount = await Bookservice.countDocuments({
      shopID,
      status: "Approved",
    });

    // ✅ Rescheduled assignments
    const rescheduledAssignments = await Vendorassign.find({
      isRescheduled: true,
      shopId: shopID,
    }).populate("bookingId");

    const rescheduledCount = rescheduledAssignments.filter(
      (assign) => assign.bookingId?.status !== "Completed"
    ).length;

    // ✅ Final response
    return res.status(200).json({
      success: true,
      message: "Completed bookings fetched successfully.",
      data: {
        totalTasks,
        totalPrice,
        completedServiceSummary,
        bookings: completedBookings, // includes invoiceNumber
        onGoingCount,
        rescheduledCount,
        lastInvoiceNumber:
          completedBookings.length === 0 ? 1 : invoiceCounter - 1,
      },
    });
  } catch (error) {
    console.error("Error in completedSummary:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching summary.",
      error: error.message,
    });
  }
};
// const completedSummary = async (req, res) => {
//   try {
//     const { shopID } = req.body;

//     if (!shopID) {
//       return res.status(400).json({
//         success: false,
//         message: "Shop ID is required.",
//       });
//     }

//     // ðŸŸ¢ Fetch all completed bookings and sort by createdAt
//     let completedBookings = await Bookservice.find({
//       shopID,
//       status: "Completed",
//     })
//       .populate("userID shopID serviceID.service")
//       .sort({ createdAt: 1 }) // sort oldest first
//       .lean();

//     const totalTasks = completedBookings.length; // Booking count âœ…

//     // ðŸŸ¢ Initialize invoice counter
//     let invoiceStart = 2;
//     let totalPrice = 0;
//     const invoiceTasks = [];

//     // ðŸŸ¢ Prepare task-wise invoice breakdown
//     completedBookings.forEach((booking) => {
//       const user = booking.userID;
//       const bookingID = booking._id;
//       const createdAt = booking.createdAt;
//       const services = booking.serviceID || [];

//       services.forEach((item) => {
//         const service = item?.service;
//         const quantity = Number(item?.quantity) || 1;
//         const price = Number(service?.price) || 0;

//         if (service?._id) {
//           for (let i = 0; i < quantity; i++) {
//             invoiceTasks.push({
//               invoiceNumber: invoiceStart++,
//               bookingID,
//               user,
//               createdAt,
//               serviceName: service.name,
//               serviceId: service._id,
//               price,
//             });

//             totalPrice += price;
//           }
//         }
//       });
//     });

//     // ðŸŸ¢ Group services for count summary
//     const serviceCountMap = {};
//     completedBookings.forEach((booking) => {
//       (booking.serviceID || []).forEach((item) => {
//         const serviceId = item?.service?._id?.toString();
//         const serviceName = item?.service?.name || "Unknown Service";
//         const quantity = Number(item?.quantity) || 1;

//         if (serviceId) {
//           if (!serviceCountMap[serviceId]) {
//             serviceCountMap[serviceId] = {
//               serviceId,
//               serviceName,
//               totalCompleted: 0,
//             };
//           }
//           serviceCountMap[serviceId].totalCompleted += quantity;
//         }
//       });
//     });

//     const completedServiceSummary = Object.values(serviceCountMap);

//     // âœ… Ongoing Bookings
//     const ongoingBookings = await Bookservice.find({
//       shopID,
//       status: "Approved",
//     });
//     const onGoingCount = ongoingBookings.length;

//     // âœ… Rescheduled Assignments
//     const rescheduledAssignments = await Vendorassign.find({
//       isRescheduled: true,
//       shopId: shopID,
//     }).populate("bookingId");

//     const rescheduledCount = rescheduledAssignments.filter((assign) => {
//       return assign.bookingId?.status !== "Completed";
//     }).length;

//     // âœ… Final Response
//     return res.status(200).json({
//       success: true,
//       message: "Completed summary fetched successfully.",
//       data: {
//         totalTasks, // âœ… Total bookings (not tasks)
//         totalPrice, // âœ… Total price from all service tasks
//         completedServiceSummary, // âœ… Aggregated service-wise count
//         bookings: completedBookings, // âœ… Original bookings
//         invoiceTasks, // âœ… Flat task list with invoiceNumber
//         onGoingCount,
//         rescheduledCount,
//         lastInvoiceNumber: invoiceTasks.length === 0 ? 1 : invoiceStart - 1,
//       },
//     });

//   } catch (error) {
//     console.error("Error in completedSummary:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Error in code.",
//       error: error.message,
//     });
//   }
// };




// complater tasklist count
// const getCompletedBookingsByUser = async (req, res) => {
  const getCompletedBookingsByUser = async (req, res) => {
  try {
    const completedBookings = await Bookservice.find({ status: "Completed" })
      .populate("userID")
      .populate("shopID")
      .populate("serviceID.service");

    // Group by user fullName + mobile
    const grouped = {};

    for (const booking of completedBookings) {
      if (!booking.userID || !booking.userID.fullName || !booking.userID.mobile) continue;

      const groupKey = `${booking.userID.fullName}_${booking.userID.mobile}`;

      if (!grouped[groupKey]) {
        grouped[groupKey] = {
          _id: groupKey,
          userID: booking.userID,
          shopID: booking.shopID,
          serviceID: [],
          jobsDone: 0,
        };
      }

      // Add services
      for (const s of booking.serviceID) {
        if (s.service) {
          grouped[groupKey].serviceID.push({
            serviceName: s.service.serviceName,
            price: s.service.price,
            quantity: s.quantity,
            subtotal: s.service.price * s.quantity,
          });
        }
      }

      // Count completed jobs
      grouped[groupKey].jobsDone += 1;
    }

    return res.status(200).json({
      success: true,
      message: "Grouped completed bookings fetched successfully.",
      data: Object.values(grouped),
    });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

const getVendorDeclinedTasksDatewise = async (req, res) => {
  try {
    const { shopID } = req.params;

    if (!shopID) {
      return res.status(400).json({
        success: false,
        message: "shopID is required",
      });
    }

    const declinedData = await Bookservice.aggregate([
      {
        $match: {
          shopID: new mongoose.Types.ObjectId(shopID),
          status: "Rejected",
        },
      },
      {
        $addFields: {
          dateOnly: {
            $dateToString: { format: "%Y-%m-%d", date: "$updatedAt" },
          },
        },
      },
      {
        $group: {
          _id: "$dateOnly",
          totalRejected: { $sum: 1 },
          bookings: { $push: "$$ROOT" },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    return res.json({
      success: true,
      message: "Datewise rejected bookings fetched successfully",
      data: declinedData,
    });
  } catch (error) {
    console.error("Error in getBookingDeclinedDatewise:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


module.exports = { book,getVendorDeclinedTasksDatewise, getBookservice,getCompletedBookingsByUser ,getAllBookedCityNames , completedSummary, getBookingservicebyShop, getBookingbyshop, userGetbookforAdmin, completedList }