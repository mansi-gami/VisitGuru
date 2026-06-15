const  {Invoice} = require('../model/invoice.model.js');
const { Bookservice } = require('../model/bookservice.model.js');
const { Service } = require('../model/service.model.js');
const mongoose = require('mongoose');
const Vendorassign  = require("../model/vendorassign.model.js");
const { Employee } = require("../model/employee.model.js"); // adjust path if 
const { Freelancer } = require("../model/freelancer.model.js"); // for vendor
const { Notification } = require("../model/notification.model.js"); // if not 
const { sendNotification } = require("../utils/Notification.js");



//Create Invoice
// const createInvoice = async (req, res) => {
//     try {
//         const shopID = req.user._id;
//         const { bookID } = req.body;

//         // Step 1: Fetch booking with populated services
//         const booking = await Bookservice.findById(bookID).populate('serviceID');
//         if (!booking) {
//             return res.status(404).json({ success: false, message: "Booking not found" });
//         }

//         const serviceDetails = booking.serviceID;
//         if (!serviceDetails || serviceDetails.length === 0) {
//             return res.status(400).json({ success: false, message: "No services found in the booking" });
//         }

//         // Step 2: Default each service with quantity 1 and calculate total
//         let totalAmount = 0;
//         const serviceData = serviceDetails.map(service => {
//             const quantity = 1;
//             const price = parseFloat(service.price || 0);
//             totalAmount += price * quantity;

//             return {
//                 service: service._id,
//                 quantity,
//             };
//         });

//         // Step 3: Create and save invoice
//         const invoice = new Invoice({
//             userID: booking.userID,
//             shopID,
//             bookID: booking._id,
//             serviceID: serviceData,
//             amount: totalAmount,
//         });

//         await invoice.save();

//         return res.status(201).json({
//             success: true,
//             message: "Invoice created successfully from booking",
//             invoice,
//         });

//     } catch (error) {
//         console.error("Invoice Creation Error:", error.message);
//         return res.status(500).json({
//             success: false,
//             message: "Server Error",
//             error: error.message,
//         });
//     }
// };
const createInvoice = async (req, res) => {
  try {
    const shopID = req.user._id;
    const { bookID } = req.body;

    if (!bookID) {
      return res.status(400).json({
        success: false,
        message: "Booking ID is required",
      });
    }

    // ✅ Check if invoice already exists for this booking
    const existingInvoice = await Invoice.findOne({
      shopID: new mongoose.Types.ObjectId(shopID),
      bookID: new mongoose.Types.ObjectId(bookID),
    });

    if (existingInvoice) {
      return res.status(400).json({
        success: false,
        message: "Invoice already exists for this booking",
        data: existingInvoice,
      });
    }

    // ✅ Fetch booking
    const booking = await Bookservice.findById(bookID).populate(
      "serviceID.service"
    );
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    const services = booking.serviceID;
    if (!services || services.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No services found in booking",
      });
    }

    let totalAmount = 0;

    // Prepare data to save and also prepare detailed response
    const invoiceServices = [];
    const detailedServices = [];

    for (let item of services) {
      const quantity = item.quantity || 1;
      const price = item.service?.price || 0;
      const serviceId = item.service?._id || null;

      const subtotal = price * quantity;
      totalAmount += subtotal;

      invoiceServices.push({
        service: serviceId,
        quantity,
      });

      detailedServices.push({
        serviceId,
        serviceName: item.service?.serviceName || "N/A",
        price,
        quantity,
        subtotal,
      });
    }

    // ✅ Create invoice with isBooking true
    const invoice = await Invoice.create({
      userID: booking.userID,
      shopID,
      bookID: booking._id,
      serviceID: invoiceServices,
      amount: totalAmount,
      status: "Approved",
      isBooking: true, // <-- 🔥 new flag
    });

    // ✅ Update booking status
    booking.status = "Approved";
    await booking.save();

    // ✅ Optional: Update assign task
    const updatedAssign = await Vendorassign.findOneAndUpdate(
      { shopId: shopID, bookingId: bookID },
      { status: "Approved" },
      { new: true }
    );

    return res.status(201).json({
      success: true,
      message: "Invoice created successfully",
      data: {
        invoiceId: invoice._id,
        bookingNumber: booking.bookingNumber,
        userID: booking.userID,
        services: detailedServices,
        serviceTotal: totalAmount,
        additionalCharge: 0,
        discount: 0,
        finalAmount: totalAmount,
        createdAt: invoice.createdAt,
        isBooking: invoice.isBooking, // <-- 🔥 response માં પણ આવશે
      },
      assignTask: updatedAssign,
    });
  } catch (error) {
    console.error("Invoice creation failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};



// const completeInvoice = async (req, res) => {
const {Category} = require("../model/category.model.js");   

const { v4: uuidv4 } = require("uuid");
// const completeInvoice = async (req, res) => {
const completeInvoice = async (req, res) => {
  try {
    const { bookID } = req.body;

    if (!bookID || !mongoose.Types.ObjectId.isValid(bookID)) {
      return res.status(400).json({ success: false, message: "Valid Booking ID is required." });
    }

    // 1️⃣ Booking fetch with aggregation
    const bookingAgg = await Bookservice.aggregate([
      { $match: { _id: new mongoose.Types.ObjectId(bookID) } },

      { $lookup: { from: "services", localField: "serviceID.service", foreignField: "_id", as: "serviceDetails" } },
      { $lookup: { from: "ratecards", localField: "serviceID.service", foreignField: "_id", as: "ratecardDetails" } },
      { $lookup: { from: "categories", localField: "serviceDetails.category", foreignField: "_id", as: "serviceCategories" } },
      { $lookup: { from: "categories", localField: "ratecardDetails.category", foreignField: "_id", as: "ratecardCategories" } },
    ]);

    if (!bookingAgg.length) return res.status(404).json({ success: false, message: "Booking not found." });

    const booking = bookingAgg[0];
    if (booking.status === "Completed") {
      return res.status(400).json({ success: false, message: "Booking already completed." });
    }

    // 2️⃣ Build services snapshot
    let serviceTotal = 0;
    const servicesFormatted = (booking.serviceID || []).map((item) => {
      const id = item.service?.toString();
      const qty = Number(item.quantity || 1);

      const serviceData = booking.serviceDetails.find((s) => s._id.toString() === id);
      const ratecardData = booking.ratecardDetails.find((r) => r._id.toString() === id);

      let serviceName = "Deleted Service";
      let price = 0;
      let type = "Deleted";
      let category = null;
      let description = "";

      if (serviceData) {
        serviceName = serviceData.serviceName;
        price = Number(serviceData.price || 0);
        description = serviceData.description || "";
        type = "Service";
        const cat = booking.serviceCategories.find((c) => c._id.toString() === serviceData.category?.toString());
        category = cat ? { _id: cat._id, name: cat.categoryName } : null;
      } else if (ratecardData) {
        serviceName = ratecardData.rateCardName || ratecardData.Description || "Ratecard";
        price = Number(ratecardData.ServiceCharge || 0);
        description = ratecardData.Description || "";
        type = "Ratecard";
        const cat = booking.ratecardCategories.find((c) => c._id.toString() === ratecardData.category?.toString());
        category = cat ? { _id: cat._id, name: cat.categoryName } : null;
      }

      const subtotal = price * qty;
      serviceTotal += subtotal;

      return {
        _id: id,
        uuid: uuidv4(),
        serviceId: id,
        serviceName,
        description,
        price,
        quantity: qty,
        subtotal,
        category,
        type,
        isLocked: true,
      };
    });

    // 3️⃣ Charges
    const additionalCharge = Number(booking.additionalCharge || 0);
    const discount = Number(booking.discount || 0);
    const finalAmount = serviceTotal + additionalCharge - discount;

    // 4️⃣ Snapshot
    const snapshot = {
      services: servicesFormatted,
      amount: finalAmount,
      frozenAt: new Date(),
      isFinal: true,
    };

    // 5️⃣ Update Booking
    const updatedBooking = await Bookservice.findByIdAndUpdate(
      bookID,
      { status: "Completed", completedSnapshot: snapshot },
      { new: true }
    );

    // 6️⃣ Invoice Number
    const completedBookings = await Bookservice.find({ shopID: booking.shopID, status: "Completed" });
    const invoiceNumber = completedBookings.length + 1;

    // 7️⃣ Create Invoice
    const invoice = await Invoice.create({
      userID: booking.userID,
      shopID: booking.shopID,
      bookID: booking._id,
      serviceID: servicesFormatted.map((s) => ({ service: s.serviceId, quantity: s.quantity })),
      amount: finalAmount,
      additionalCharge,
      discount,
      status: "Completed",
      invoiceNumber,
      completedSnapshot: snapshot,
    });

    return res.status(201).json({
      success: true,
      message: "Invoice created successfully and booking marked as Completed.",
      data: {
        invoiceId: invoice._id,
        services: servicesFormatted,
        serviceTotal,
        additionalCharge,
        discount,
        finalAmount,
        frozenAt: snapshot.frozenAt,
        isFrozen: snapshot.isFinal,
      },
    });
  } catch (error) {
    console.error("completeInvoice error:", error);
    return res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};





// create invoice for employee

const createInvoiceForEmployee = async (req, res) => {
    try {
        const employeeID = req.user._id;
        const { bookID } = req.body;

        if (!bookID || !employeeID) {
            return res.status(400).json({
                success: false,
                message: "bookID and employeeID are required."
            });
        }

        // Step 1: Fetch booking with populated services
        const booking = await Bookservice.findById(bookID).populate('serviceID.service');

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        const serviceDetails = booking.serviceID;
        if (!serviceDetails || serviceDetails.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No services found in the booking"
            });
        }

        // Step 2: Prepare invoice service data
        let totalAmount = 0;
        const serviceData = serviceDetails.map(item => {
            const service = item.service;
            const price = parseFloat(service?.price || 0);
            const quantity = item.quantity || 1;
            totalAmount += price * quantity;

            return {
                service: service._id || service,
                quantity
            };
        });

        // Step 3: Create Invoice
        const invoice = new Invoice({
            userID: booking.userID,
            employeeID,
            bookID: booking._id,
            serviceID: serviceData,
            amount: totalAmount,
            date: booking.date || new Date(),       // fallback to current date
            time: booking.time || new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) // fallback to current time
        });

        await invoice.save();

        // Step 4: Always set booking status to "Approved"
        booking.status = 'Approved';
        await booking.save();

        return res.status(201).json({
            success: true,
            message: "Invoice created successfully and booking status set to Approved.",
            invoice
        });

    } catch (error) {
        console.error("Invoice Creation Error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message
        });
    }
};


const updateInvoiceStatus = async (req, res) => {
  try {
    const { bookID } = req.body;

    if (!bookID) {
      return res.status(400).json({
        success: false,
        message: "bookID is required",
      });
    }

    // 1️⃣ Find invoice by bookID
    const invoice = await Invoice.findOne({ bookID });
    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    // 2️⃣ Update invoice status to Completed
    invoice.status = "Completed";
    await invoice.save();

    // 3️⃣ Update related booking status to Completed
    const booking = await Bookservice.findById(bookID)
      .populate("userID")   // Customer info
      .populate("shopID");  // Shop/vendor info
    if (booking) {
      booking.status = "Completed";
      await booking.save();
    }

    // 4️⃣ Update Vendor Assign Status
    const updatedAssign = await Vendorassign.findOne({
      empId: booking.shopID?._id,
      bookingId: bookID,
    });

    if (updatedAssign && updatedAssign.status !== "Completed") {
      updatedAssign.status = "Completed";
      await updatedAssign.save();
    }

    // 5️⃣ Send notification to vendor with employee & customer names
    if (updatedAssign) {
      const employee = await Employee.findById(updatedAssign.empId); // Employee info
      const vendor = booking.shopID; // Vendor info
      const customer = booking.userID; // Customer info

      if (vendor?.fcmToken) {
        await sendNotification({
          token: vendor.fcmToken,
          title: "Task Completed",
          description: `Employee ${employee?.firstName} ${employee?.lastName} has completed the task for customer ${customer?.firstName} ${customer?.lastName}.`,
          recipientType: "freelancer", // Vendor
          freelancerId: vendor._id,
          employeeId: employee._id,
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: "Invoice and booking status updated to Completed",
      invoice,
      booking,
      assignTask: updatedAssign || "No Vendor assignment found",
    });

  } catch (error) {
    console.error("Status Update Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};
//Get Invoice
// const getInvoice = async (req, res) => {
//   try {
//     const shopId = req.user._id;
//     const { bookID } = req.body;

//     if (!bookID || !mongoose.Types.ObjectId.isValid(bookID)) {
//       return res.status(400).json({
//         success: false,
//         message: "Valid booking ID is required",
//       });
//     }

//     // ✅ Fetch booking to check status + snapshot
//     const booking = await Bookservice.findById(bookID)
//       .populate("userID", "fullName mobile address pincode")
//       .lean();

//     if (!booking) {
//       return res.status(404).json({
//         success: false,
//         message: "Booking not found",
//       });
//     }

//     let invoiceNumber = null;

//     // ✅ Generate invoice number if not present
//     const invoice = await Invoice.findOne({ shopID: shopId, bookID }).lean();
//     if (!invoice) {
//       return res.status(404).json({
//         success: false,
//         message: "Invoice not found",
//       });
//     }

//     if (!invoice.invoiceNumber) {
//       const completedBookings = await Bookservice.find({
//         shopID: shopId,
//         status: "Completed",
//       }).sort({ createdAt: 1 });

//       invoiceNumber =
//         completedBookings.findIndex((b) => b._id.toString() === bookID) + 1;
//     } else {
//       invoiceNumber = invoice.invoiceNumber;
//     }

//     // ✅ If booking is completed and snapshot exists → use it directly
//     if (
//       booking.status === "Completed" &&
//       booking.completedSnapshot &&
//       booking.completedSnapshot.serviceID?.length
//     ) {
//       const snapshot = booking.completedSnapshot;

//       const finalAmount =
//         Number(snapshot.amount || 0) +
//         Number(invoice.additionalCharge || 0) -
//         Number(invoice.discount || 0);

//       return res.status(200).json({
//         success: true,
//         message: "Invoice fetched using frozen snapshot",
//         data: {
//           invoiceId: invoice._id,
//           invoiceNumber,
//           user: booking.userID || null,
//           services: snapshot.serviceID.map((item) => ({
//             serviceId: item.service,
//             serviceName: item.serviceName,
//             quantity: item.quantity,
//             price: item.price,
//             subtotal: item.subtotal,
//             details: item.details,
//           })),
//           serviceTotal: snapshot.amount,
//           additionalCharge: Number(invoice.additionalCharge || 0),
//           discount: Number(invoice.discount || 0),
//           finalAmount,
//           createdAt: invoice.createdAt,
//         },
//       });
//     }

//     // 🔄 Else use dynamic aggregation logic (same as before)
//     const invoiceData = await Invoice.aggregate([
//       {
//         $match: {
//           shopID: shopId,
//           bookID: new mongoose.Types.ObjectId(bookID),
//         },
//       },
//       { $unwind: "$serviceID" },
//       {
//         $lookup: {
//           from: "services",
//           localField: "serviceID.service",
//           foreignField: "_id",
//           as: "serviceInfo",
//         },
//       },
//       {
//         $lookup: {
//           from: "ratecards",
//           localField: "serviceID.service",
//           foreignField: "_id",
//           as: "ratecardInfo",
//         },
//       },
//       {
//         $addFields: {
//           "serviceID.details": {
//             $cond: [
//               { $gt: [{ $size: "$serviceInfo" }, 0] },
//               { $arrayElemAt: ["$serviceInfo", 0] },
//               { $arrayElemAt: ["$ratecardInfo", 0] },
//             ],
//           },
//           "serviceID.name": {
//             $cond: [
//               { $gt: [{ $size: "$serviceInfo" }, 0] },
//               { $arrayElemAt: ["$serviceInfo.serviceName", 0] },
//               { $arrayElemAt: ["$ratecardInfo.rateCardName", 0] },
//             ],
//           },
//           "serviceID.price": {
//             $cond: [
//               { $gt: [{ $size: "$serviceInfo" }, 0] },
//               { $toDouble: { $arrayElemAt: ["$serviceInfo.price", 0] } },
//               {
//                 $toDouble: { $arrayElemAt: ["$ratecardInfo.ServiceCharge", 0] },
//               },
//             ],
//           },
//           "serviceID.subtotal": {
//             $multiply: [
//               { $toDouble: "$serviceID.quantity" },
//               {
//                 $cond: [
//                   { $gt: [{ $size: "$serviceInfo" }, 0] },
//                   { $toDouble: { $arrayElemAt: ["$serviceInfo.price", 0] } },
//                   {
//                     $toDouble: {
//                       $arrayElemAt: ["$ratecardInfo.ServiceCharge", 0],
//                     },
//                   },
//                 ],
//               },
//             ],
//           },
//         },
//       },
//       { $project: { serviceInfo: 0, ratecardInfo: 0 } },
//       {
//         $group: {
//           _id: "$_id",
//           doc: { $first: "$$ROOT" },
//           serviceID: { $push: "$serviceID" },
//         },
//       },
//       {
//         $replaceRoot: {
//           newRoot: { $mergeObjects: ["$doc", { serviceID: "$serviceID" }] },
//         },
//       },
//       {
//         $addFields: {
//           serviceTotal: { $sum: "$serviceID.subtotal" },
//           amount: { $sum: "$serviceID.subtotal" },
//         },
//       },
//     ]);

//     if (!invoiceData[0]) {
//       return res.status(404).json({
//         success: false,
//         message: "Invoice data not found",
//       });
//     }

//     const finalData = invoiceData[0];

//     const updatedAssign = await Vendorassign.findOneAndUpdate(
//       { shopId: shopId, bookingId: bookID },
//       { status: "Approved" },
//       { new: true }
//     );

//     return res.status(200).json({
//       success: true,
//       message: "Invoice fetched successfully",
//       data: {
//         invoiceId: finalData._id,
//         invoiceNumber,
//         user: booking.userID || null,
//         services: finalData.serviceID.map((item) => ({
//           serviceId: item.service,
//           serviceName: item.name,
//           quantity: item.quantity,
//           price: item.price,
//           subtotal: item.subtotal,
//           details: item.details,
//         })),
//         serviceTotal: finalData.amount,
//         additionalCharge: Number(invoice.additionalCharge || 0),
//         discount: Number(invoice.discount || 0),
//         finalAmount:
//           Number(finalData.amount) +
//           Number(invoice.additionalCharge || 0) -
//           Number(invoice.discount || 0),
//         createdAt: invoice.createdAt,
//       },
//       assignTask: updatedAssign,
//     });
//   } catch (error) {
//     console.error("Get invoice error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Server Error",
//       error: error.message,
//     });
//   }
// };

const {Ratecard} = require("../model/ratecard.model.js");
const getInvoice = async (req, res) => {
  try {
    const shopId = req.body.shopID || req.user?._id;
    const { bookID } = req.body;

    if (!shopId || !mongoose.Types.ObjectId.isValid(shopId))
      return res.status(400).json({
        success: false,
        message: "Valid shop ID is required",
      });

    if (!bookID || !mongoose.Types.ObjectId.isValid(bookID))
      return res.status(400).json({
        success: false,
        message: "Valid booking ID is required",
      });

    // Fetch booking
    const booking = await Bookservice.findById(bookID)
      .populate("userID", "fullName mobile address city pincode")
      .lean();

    if (!booking)
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });

    // Fetch invoice
    const invoice = await Invoice.findOne({ shopID: shopId, bookID }).lean();
    if (!invoice)
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });

    // Generate invoice number if missing
    let invoiceNumber = invoice.invoiceNumber;
    if (!invoiceNumber) {
      const completedBookings = await Bookservice.find({ shopID, status: "Completed" }).sort({ createdAt: 1 });
      invoiceNumber = completedBookings.findIndex((b) => b._id.toString() === bookID) + 1;
    }

    // Collect all service & ratecard IDs
    const allServiceIds = (booking.serviceID || []).flatMap((s) => [
      s.service?.toString(),
      s.ratecard?.toString(),
    ]).filter(Boolean);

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
        [...services.map((s) => s.category?.toString()), ...ratecards.map((r) => r.category?.toString())].filter(Boolean)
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

    let serviceTotal = 0;
    let servicesFormatted = [];
    let isFrozen = false;

    // Handle completed booking snapshot
    if (booking.status === "Completed") {
      if (booking.completedSnapshot?.services?.length && booking.completedSnapshot.isFinal) {
        // Use frozen snapshot exactly
        servicesFormatted = booking.completedSnapshot.services.map((svc) => ({
          ...svc,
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
        }));
        serviceTotal = booking.completedSnapshot.amount || 0;
        isFrozen = true;
      } else {
        // Build snapshot dynamically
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
            serviceName = ratecard.rateCardName || ratecard.Description || "Ratecard";
            price = Number(ratecard.ServiceCharge || 0);
            categoryId = ratecard.category?.toString() || null;
            description = ratecard.Description || "";
            type = "Ratecard";
          }

          const subtotal = price * qty;
          serviceTotal += subtotal;

          return {
            uuid: uuidv4(),
            serviceId: id,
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

        // Make services unique by serviceId
        const uniqueServicesMap = new Map();
        tempServices.forEach((svc) => {
          if (!uniqueServicesMap.has(svc.serviceId)) uniqueServicesMap.set(svc.serviceId, svc);
        });
        servicesFormatted = Array.from(uniqueServicesMap.values());

        // Freeze snapshot in DB
        await Bookservice.findByIdAndUpdate(booking._id, {
          $set: {
            "completedSnapshot.services": servicesFormatted,
            "completedSnapshot.amount": serviceTotal,
            "completedSnapshot.frozenAt": new Date(),
            "completedSnapshot.isFinal": true,
          },
        });

        isFrozen = true;
      }
    } else {
      // Live calculation → booking not completed
      servicesFormatted = (booking.serviceID || []).map((svc) => {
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
          serviceName = ratecard.rateCardName || ratecard.Description || "Ratecard";
          price = Number(ratecard.ServiceCharge || 0);
          categoryId = ratecard.category?.toString() || null;
          description = ratecard.Description || "";
          type = "Ratecard";
        }

        const subtotal = price * qty;
        serviceTotal += subtotal;

        return {
          uuid: uuidv4(),
          serviceId: id,
          serviceName,
          description,
          price,
          quantity: qty,
          subtotal,
          category: categoryId
            ? { _id: categoryId, name: categoryMap[categoryId] || null }
            : null,
          type,
          isLocked: false,
          isFinal: false,
        };
      });
    }

    const finalAmount = serviceTotal + Number(invoice.additionalCharge || 0) - Number(invoice.discount || 0);

    return res.status(200).json({
      success: true,
      message: booking.status === "Completed"
        ? "Invoice fetched using frozen snapshot"
        : "Invoice fetched (live, booking not completed)",
      data: {
        invoiceId: invoice._id,
        invoiceNumber,
        user: booking.userID || null,
        services: servicesFormatted,
        serviceTotal,
        additionalCharge: Number(invoice.additionalCharge || 0),
        discount: Number(invoice.discount || 0),
        finalAmount,
        createdAt: invoice.createdAt,
        shopId,
        isFrozen,
      },
    });
  } catch (error) {
    console.error("Get invoice error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};



//Get invoice for employee

// const getInvoiceForEmployee = async (req, res) => {
//   try {
//     const employeeId = req.user?._id || req.body.employeeID;
//     const { bookID } = req.body;

//     // Validate ObjectIDs
//     if (!mongoose.Types.ObjectId.isValid(employeeId) || !mongoose.Types.ObjectId.isValid(bookID)) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid employeeID or bookID.",
//       });
//     }

//     console.log("Searching Invoice for:", { employeeID: employeeId, bookID });

//     // Find invoice by bookID only (ignore employeeID check)
//     const invoice = await Invoice.findOne({
//       bookID: new mongoose.Types.ObjectId(bookID),
//     })
//       .populate("userID", "fullName mobile address pincode")
//       .populate("serviceID.service", "serviceName price");

//     if (!invoice) {
//       return res.status(404).json({
//         success: false,
//         message: "Invoice not found",
//       });
//     }

//     // Assign booking number if missing
//     if (!invoice.bookingNumber) {
//       const maxBooking = await Invoice.findOne({ bookingNumber: { $exists: true } })
//         .sort({ bookingNumber: -1 })
//         .select("bookingNumber");

//       invoice.bookingNumber = maxBooking ? maxBooking.bookingNumber + 1 : 1;
//       await invoice.save();
//     }

//     // Prepare service data
//     const services = invoice.serviceID.map((item) => {
//       const price = Number(item.service?.price || 0);
//       const quantity = item.quantity || 1;
//       const subtotal = price * quantity;
//       return {
//         serviceId: item.service?._id,
//         serviceName: item.service?.serviceName || "N/A",
//         price,
//         quantity,
//         subtotal,
//       };
//     });

//     const serviceTotal = services.reduce((sum, s) => sum + s.subtotal, 0);
//     const additionalCharge = Number(invoice.additionalCharge || 0);
//     const discount = Number(invoice.discount || 0);
//     const finalAmount = serviceTotal + additionalCharge - discount;

//     return res.status(200).json({
//       success: true,
//       message: "Invoice fetched successfully",
//       data: {
//         invoiceId: invoice._id,
//         bookingNumber: invoice.bookingNumber,
//         user: invoice.userID,
//         services,
//         serviceTotal,
//         additionalCharge,
//         discount,
//         finalAmount,
//         status: invoice.status,  // Remains as "Completed" if already completed
//         createdAt: invoice.createdAt,
//       },
//     });

//   } catch (error) {
//     console.error("Get Invoice Error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Server Error",
//       error: error.message,
//     });
//   }
// };
const getInvoiceForEmployee = async (req, res) => {
  try {
    const { shopID, bookID, invoiceID } = req.body;

    // -----------------------------
    // Validate ObjectIDs
    // -----------------------------
    if (!shopID || !mongoose.Types.ObjectId.isValid(shopID)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shopID.",
      });
    }

    if (bookID && !mongoose.Types.ObjectId.isValid(bookID)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bookID.",
      });
    }

    if (invoiceID && !mongoose.Types.ObjectId.isValid(invoiceID)) {
      return res.status(400).json({
        success: false,
        message: "Invalid invoiceID.",
      });
    }

    // -----------------------------
    // Build match condition
    // -----------------------------
    let matchCondition = {};
    if (invoiceID) {
      matchCondition._id = new mongoose.Types.ObjectId(invoiceID);
    } else if (bookID) {
      matchCondition.bookID = new mongoose.Types.ObjectId(bookID);
    } else {
      return res.status(400).json({
        success: false,
        message: "Either invoiceID or bookID is required.",
      });
    }

    // -----------------------------
    // ✅ Fetch Booking (to check snapshot)
    // -----------------------------
    const booking = await Bookservice.findOne({
      _id: bookID,
      shopID: shopID,
    })
      .populate("userID", "fullName mobile address pincode")
      .lean();

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    const invoiceDoc = await Invoice.findOne(matchCondition).lean();
    if (!invoiceDoc) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    // -----------------------------
    // ✅ If Completed → use frozen snapshot (same as completedList)
    // -----------------------------
    if (
      booking.status === "Completed" &&
      booking.completedSnapshot?.services?.length &&
      booking.completedSnapshot.isFinal
    ) {
      const snapshot = booking.completedSnapshot;

      const finalAmount =
        Number(snapshot.amount || 0) +
        Number(invoiceDoc.additionalCharge || 0) -
        Number(invoiceDoc.discount || 0);

      return res.status(200).json({
        success: true,
        message: "Invoice fetched using frozen snapshot",
        data: {
          invoiceId: invoiceDoc._id,
          invoiceNumber: invoiceDoc.invoiceNumber || null,
          user: booking.userID || null,
          services: snapshot.services.map((svc) => ({
            uuid: svc.uuid,
            serviceId: svc.serviceId,
            serviceName: svc.serviceName,
            description: svc.description,
            price: svc.price,
            quantity: svc.quantity,
            subtotal: svc.subtotal,
            category: svc.category,
            type: svc.type,
            isLocked: svc.isLocked,
            isFinal: svc.isFinal,
          })),
          serviceTotal: snapshot.amount,
          additionalCharge: Number(invoiceDoc.additionalCharge || 0),
          discount: Number(invoiceDoc.discount || 0),
          finalAmount,
          status: invoiceDoc.status,
          createdAt: invoiceDoc.createdAt,
        },
      });
    }

    // -----------------------------
    // 🔄 Else fall back to aggregation logic (unchanged)
    // -----------------------------
    const invoiceData = await Invoice.aggregate([
      { $match: matchCondition },

      // Populate user info
      {
        $lookup: {
          from: "users",
          localField: "userID",
          foreignField: "_id",
          as: "userInfo",
        },
      },
      { $unwind: { path: "$userInfo", preserveNullAndEmptyArrays: true } },

      // unwind service entries
      { $unwind: { path: "$serviceID", preserveNullAndEmptyArrays: true } },

      {
        $lookup: {
          from: "services",
          localField: "serviceID.service",
          foreignField: "_id",
          as: "serviceInfo",
        },
      },
      { $unwind: { path: "$serviceInfo", preserveNullAndEmptyArrays: true } },

      {
        $lookup: {
          from: "ratecards",
          localField: "serviceID.service",
          foreignField: "_id",
          as: "ratecardInfo",
        },
      },
      { $unwind: { path: "$ratecardInfo", preserveNullAndEmptyArrays: true } },

      {
        $addFields: {
          "serviceID.details": {
            $ifNull: ["$serviceInfo", "$ratecardInfo"],
          },
          "serviceID.serviceName": {
            $ifNull: [
              "$serviceInfo.serviceName",
              { $ifNull: ["$ratecardInfo.Description", "Unknown Service"] },
            ],
          },
          "serviceID.price": {
            $toDouble: {
              $ifNull: [
                {
                  $ifNull: [
                    "$serviceInfo.price",
                    "$ratecardInfo.ServiceCharge",
                  ],
                },
                0,
              ],
            },
          },
          "serviceID.subtotal": {
            $multiply: [
              { $toDouble: { $ifNull: ["$serviceID.quantity", 0] } },
              {
                $toDouble: {
                  $ifNull: [
                    {
                      $ifNull: [
                        "$serviceInfo.price",
                        "$ratecardInfo.ServiceCharge",
                      ],
                    },
                    0,
                  ],
                },
              },
            ],
          },
        },
      },

      { $project: { serviceInfo: 0, ratecardInfo: 0 } },

      {
        $group: {
          _id: "$_id",
          doc: { $first: "$$ROOT" },
          serviceID: { $push: "$serviceID" },
        },
      },
      {
        $replaceRoot: {
          newRoot: { $mergeObjects: ["$doc", { serviceID: "$serviceID" }] },
        },
      },

      {
        $addFields: {
          serviceTotal: { $sum: "$serviceID.subtotal" },
          additionalCharge: {
            $toDouble: { $ifNull: ["$additionalCharge", 0] },
          },
          discount: { $toDouble: { $ifNull: ["$discount", 0] } },
        },
      },
      {
        $addFields: {
          finalAmount: {
            $subtract: [
              { $add: ["$serviceTotal", "$additionalCharge"] },
              "$discount",
            ],
          },
        },
      },
    ]);

    if (!invoiceData.length) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    const invoice = invoiceData[0];

    return res.status(200).json({
      success: true,
      message: "Invoice fetched successfully",
      data: {
        invoiceId: invoice._id,
        invoiceNumber: invoice.invoiceNumber || null,
        user: invoice.userInfo,
        services: (invoice.serviceID || []).map((s) => ({
          serviceId: s.service,
          serviceName: s.serviceName,
          price: s.price,
          quantity: s.quantity || 1,
          subtotal: s.subtotal,
          details: s.details || null,
        })),
        serviceTotal: invoice.serviceTotal,
        additionalCharge: invoice.additionalCharge || 0,
        discount: invoice.discount || 0,
        finalAmount: invoice.finalAmount,
        status: invoice.status,
        createdAt: invoice.createdAt,
      },
    });
  } catch (error) {
    console.error("Get Invoice Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};








const updateInvoice = async (req, res) => {
  try {
    let {
      bookID,
      addServiceIDs = [],
      removeServiceIDs = [],
      updateServiceData = [],
      addRatecardIDs = []
    } = req.body;

    if (!bookID || !mongoose.Types.ObjectId.isValid(bookID)) {
      return res.status(400).json({
        success: false,
        message: "Valid Booking ID is required"
      });
    }

    // -----------------------------
    // Normalize inputs
    // -----------------------------
    if (typeof removeServiceIDs === "string")
      removeServiceIDs = removeServiceIDs.split(",").map(id => id.trim());

    if (typeof addServiceIDs === "string")
      addServiceIDs = addServiceIDs.split(",").map(id => id.trim());

    if (typeof addRatecardIDs === "string")
      addRatecardIDs = addRatecardIDs.split(",").map(id => id.trim());

    if (typeof updateServiceData === "string")
      updateServiceData = JSON.parse(updateServiceData);

    removeServiceIDs = removeServiceIDs.filter(id =>
      mongoose.Types.ObjectId.isValid(id)
    );
    addServiceIDs = addServiceIDs.filter(id =>
      mongoose.Types.ObjectId.isValid(id)
    );
    addRatecardIDs = addRatecardIDs.filter(id =>
      mongoose.Types.ObjectId.isValid(id)
    );
    updateServiceData = updateServiceData.filter(
      item =>
        item.service &&
        mongoose.Types.ObjectId.isValid(item.service) &&
        typeof item.quantity === "number"
    );

    // -----------------------------
    // Fetch invoice
    // -----------------------------
    const invoice = await Invoice.findOne({ bookID });
    if (!invoice)
      return res
        .status(404)
        .json({ success: false, message: "Invoice not found" });

    // -----------------------------
    // Remove services
    // -----------------------------
    invoice.serviceID = invoice.serviceID.filter(
      s => s.service && !removeServiceIDs.includes(s.service.toString())
    );

    // -----------------------------
    // Update quantities
    // -----------------------------
    for (let { service, quantity } of updateServiceData) {
      const index = invoice.serviceID.findIndex(
        s => s.service && s.service.toString() === service
      );
      if (index !== -1) {
        if (quantity === 0) invoice.serviceID.splice(index, 1);
        else invoice.serviceID[index].quantity = Math.max(quantity, 1);
      } else if (quantity > 0) {
        invoice.serviceID.push({ service, quantity });
      }
    }

    // -----------------------------
    // Add new services
    // -----------------------------
    for (let id of addServiceIDs) {
      if (!invoice.serviceID.some(s => s.service && s.service.toString() === id)) {
        invoice.serviceID.push({ service: id, quantity: 1 });
      }
    }

    // -----------------------------
    // Add Ratecards as services automatically
    // -----------------------------
    if (addRatecardIDs.length > 0) {
      const ratecards = await Ratecard.find({ _id: { $in: addRatecardIDs } });
      for (let rc of ratecards) {
        if (
          !invoice.serviceID.some(
            s => s.service && s.service.toString() === rc._id.toString()
          )
        ) {
          invoice.serviceID.push({ service: rc._id, quantity: 1 });
        }
      }
    }

    await invoice.save();

    // -----------------------------
    // Sync booking
    // -----------------------------
    const booking = await Bookservice.findById(bookID);
    if (booking) {
      booking.serviceID = invoice.serviceID.map(item => ({
        service: item.service,
        quantity: item.quantity
      }));
      await booking.save();
    }

    // -----------------------------
    // Aggregate with type-casting fix
    // -----------------------------
    const invoiceData = await Invoice.aggregate([
      { $match: { _id: invoice._id } },
      { $unwind: "$serviceID" },
      {
        $lookup: {
          from: "services",
          localField: "serviceID.service",
          foreignField: "_id",
          as: "serviceInfo"
        }
      },
      {
        $lookup: {
          from: "ratecards",
          localField: "serviceID.service",
          foreignField: "_id",
          as: "ratecardInfo"
        }
      },
      {
        $addFields: {
          "serviceID.details": {
            $cond: [
              { $gt: [{ $size: "$serviceInfo" }, 0] },
              { $arrayElemAt: ["$serviceInfo", 0] },
              { $arrayElemAt: ["$ratecardInfo", 0] }
            ]
          },
          "serviceID.name": {
            $cond: [
              { $gt: [{ $size: "$serviceInfo" }, 0] },
              { $arrayElemAt: ["$serviceInfo.serviceName", 0] },
              { $arrayElemAt: ["$ratecardInfo.rateCardName", 0] }
            ]
          },
          "serviceID.price": {
            $cond: [
              { $gt: [{ $size: "$serviceInfo" }, 0] },
              { $toDouble: { $arrayElemAt: ["$serviceInfo.price", 0] } },
              { $toDouble: { $arrayElemAt: ["$ratecardInfo.ServiceCharge", 0] } }
            ]
          },
          // ✅ FIX: ensure quantity is numeric before multiplying
          "serviceID.subtotal": {
            $multiply: [
              { $toDouble: { $ifNull: ["$serviceID.quantity", 0] } },
              {
                $cond: [
                  { $gt: [{ $size: "$serviceInfo" }, 0] },
                  { $toDouble: { $arrayElemAt: ["$serviceInfo.price", 0] } },
                  { $toDouble: { $arrayElemAt: ["$ratecardInfo.ServiceCharge", 0] } }
                ]
              }
            ]
          }
        }
      },
      { $project: { serviceInfo: 0, ratecardInfo: 0 } },
      {
        $group: {
          _id: "$_id",
          doc: { $first: "$$ROOT" },
          serviceID: { $push: "$serviceID" }
        }
      },
      {
        $replaceRoot: {
          newRoot: { $mergeObjects: ["$doc", { serviceID: "$serviceID" }] }
        }
      },
      {
        $addFields: {
          amount: { $sum: "$serviceID.subtotal" }
        }
      }
    ]);

    return res.status(200).json({
      success: true,
      message: "Invoice updated successfully with service & ratecard details",
      data: invoiceData[0]
    });
  } catch (error) {
    console.error("Update Invoice Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message
    });
  }
};


//update invoice
// const updateInvoice = async (req, res) => {
//     try {
//         let { _id, addServiceIDs = [], removeServiceIDs = [], updateServiceData = [] } = req.body;

//         // Normalize the removeServiceIDs if it's a string
//         if (typeof removeServiceIDs === 'string') {
//             removeServiceIDs = removeServiceIDs.split(',').map(id => id.trim()).filter(Boolean);
//         }

//         // Normalize the addServiceIDs if it's a string
//         if (typeof addServiceIDs === 'string') {
//             addServiceIDs = addServiceIDs.split(',').map(id => id.trim()).filter(Boolean);
//         }

//         // Normalize updateServiceData if it's a string
//         if (typeof updateServiceData === 'string') {
//             updateServiceData = JSON.parse(updateServiceData);
//         }

//         // âœ… Fetch and validate the invoice
//         const invoice = await Invoice.findById(_id);
//         if (!invoice) {
//             return res.status(404).json({ success: false, message: "Invoice not found" });
//         }

//         // âœ… Remove services that are marked for removal
//         invoice.serviceID = invoice.serviceID.filter(service => !removeServiceIDs.includes(service.service.toString()));

//         // âœ… Update quantities of services in updateServiceData
//         for (let update of updateServiceData) {
//             const { service, quantity } = update;
//             if (!service || isNaN(quantity) || quantity < 1) continue;

//             // Find the service in the current invoice
//             const serviceIndex = invoice.serviceID.findIndex(s => s.service.toString() === service);
//             if (serviceIndex !== -1) {
//                 // If the service exists, update its quantity
//                 invoice.serviceID[serviceIndex].quantity = quantity;
//             } else {
//                 // If the service doesn't exist, add it to the service list
//                 invoice.serviceID.push({
//                     service,
//                     quantity
//                 });
//             }
//         }

//         // âœ… Add new services to the invoice
//         for (let newServiceID of addServiceIDs) {
//             // Check if this service is already in the invoice
//             const existingServiceIndex = invoice.serviceID.findIndex(service => service.service.toString() === newServiceID);
//             if (existingServiceIndex === -1) {
//                 // If service is not already in the invoice, add it with quantity 1 (or any default quantity)
//                 invoice.serviceID.push({
//                     service: newServiceID,
//                     quantity: 1
//                 });
//             }
//         }

//         // âœ… Recalculate the total amount of the invoice
//         let totalAmount = 0;
//         for (let serviceItem of invoice.serviceID) {
//             const dbService = await Service.findById(serviceItem.service);
//             if (dbService) {
//                 const price = parseFloat(dbService.price);
//                 totalAmount += price * serviceItem.quantity;  // Calculate total based on updated quantity
//             }
//         }

//         // âœ… Update the invoice with the new total
//         invoice.amount = totalAmount;

//         // âœ… Save the updated invoice
//         await invoice.save();

//         // âœ… Return the updated invoice
//         return res.status(200).json({
//             success: true,
//             message: "Invoice updated successfully",
//             data: invoice
//         });

//     } catch (error) {
//         console.error("Update Invoice Error:", error.message);
//         return res.status(500).json({
//             success: false,
//             message: "Server Error",
//             error: error.message
//         });
//     }
// };


// Update Discount or Additional Charge
const updateChargesAndDiscount = async (req, res) => {
  try {
    const { bookID, additionalCharge = 0, discount = 0 } = req.body;

    if (!bookID) {
      return res.status(400).json({ success: false, message: 'bookID is required' });
    }

    const invoice = await Invoice.findOne({ bookID }).populate('serviceID.service', 'price');

    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found for this booking' });
    }

    // Recalculate base total from service prices
    const baseTotal = invoice.serviceID.reduce((sum, item) => {
      const price = Number(item.service?.price || 0);
      return sum + price * item.quantity;
    }, 0);

    const finalAmount = baseTotal + Number(additionalCharge) - Number(discount);

    // Save updates
    invoice.additionalCharge = Number(additionalCharge);
    invoice.discount = Number(discount);
    invoice.amount = finalAmount;

    await invoice.save();

    return res.status(200).json({
      success: true,
      message: 'Invoice updated successfully using bookID',
      invoice,
    });
  } catch (error) {
    console.error('Error updating charges by bookID:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};







module.exports = { createInvoice, createInvoiceForEmployee,updateInvoiceStatus, completeInvoice, getInvoice, getInvoiceForEmployee, updateInvoice, updateChargesAndDiscount }
