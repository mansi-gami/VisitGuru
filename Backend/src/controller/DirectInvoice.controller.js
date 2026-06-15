const { DirectInvoice } = require("../model/DirectInvoice.model");
const { Service } = require("../model/service.model");
const mongoose = require('mongoose');


// create direct invoice
const createInvoiceWithoutBooking = async (req, res) => {
    try {
        const shopID = req.user._id;
        let { services, quantities, userName, userPhone, additionalCharge = 0, discount = 0 } = req.body;

        // Basic validation
        if (!services || !quantities || !userName || !userPhone) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }

        services = services.split(',').map(s => s.trim());
        quantities = quantities.split(',').map(q => Number(q));

        if (services.length !== quantities.length) {
            return res.status(400).json({ success: false, message: "Services and quantities length mismatch" });
        }

        // Convert charges to numbers
        additionalCharge = parseFloat(additionalCharge);
        discount = parseFloat(discount);
        if (isNaN(additionalCharge) || isNaN(discount)) {
            return res.status(400).json({ success: false, message: "Invalid discount or additional charge" });
        }

        let totalAmount = 0;
        const serviceData = [];

        for (let i = 0; i < services.length; i++) {
            const serviceID = services[i];
            const quantity = quantities[i] || 1;

            const service = await Service.findById(serviceID);
            if (!service) {
                return res.status(404).json({ success: false, message: `Service not found: ${serviceID}` });
            }

            const price = parseFloat(service.price || 0);
            totalAmount += price * quantity;

            serviceData.push({ service: service._id, quantity });
        }

        // Final calculation
        totalAmount += additionalCharge - discount;

        const invoice = new DirectInvoice({
            shopID,
            userName,
            userPhone,
            serviceID: serviceData,
            amount: totalAmount,
            additionalCharge,
            discount,
        });

        await invoice.save();

        return res.status(201).json({
            success: true,
            message: "Direct invoice created successfully",
            invoice,
        });

    } catch (error) {
        console.error("Invoice Creation Error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.message,
        });
    }
};

//get directinvoice
const getDirectInvoice = async (req, res) => {
  try {
    const shopId = req.user?._id || req.body.shopID;
    const invoiceId = req.params.invoiceId || req.body.invoiceId;

    if (!shopId || !mongoose.Types.ObjectId.isValid(shopId))
      return res.status(400).json({ success: false, message: "Valid Shop ID is required." });

    if (!invoiceId || !mongoose.Types.ObjectId.isValid(invoiceId))
      return res.status(400).json({ success: false, message: "Valid Invoice ID is required." });

    // -------------------------------
    // Aggregation to fetch invoice + service + ratecard data
    // -------------------------------
    const invoices = await DirectInvoice.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(invoiceId),
          shopID: new mongoose.Types.ObjectId(shopId)
        }
      },
      {
        $lookup: {
          from: "services",
          localField: "serviceID.service",
          foreignField: "_id",
          as: "servicesData"
        }
      },
      {
        $lookup: {
          from: "ratecards",
          localField: "serviceID.service",
          foreignField: "_id",
          as: "ratecardsData"
        }
      },
      { $limit: 1 }
    ]);

    if (!invoices || invoices.length === 0)
      return res.status(404).json({ success: false, message: "Invoice not found" });

    const invoice = invoices[0];

    let finalServices = [];
    let isFrozen = false;

    if (invoice.status === "Completed" && invoice.completedSnapshot?.isFinal) {
      // Use frozen snapshot
      finalServices = invoice.completedSnapshot.services.map(s => ({ ...s, isLocked: true }));
      isFrozen = true;
    } else {
      // Dynamically build services
      finalServices = (invoice.serviceID || []).map(item => {
        const service = invoice.servicesData.find(s => s._id.toString() === item.service?.toString());
        const ratecard = invoice.ratecardsData.find(r => r._id.toString() === item.service?.toString());
        const qty = Number(item.quantity || 1);

        if (service) {
          const price = Number(service.price || 0);
          return {
            serviceId: service._id,
            serviceName: service.serviceName,
            description: service.description || "",
            price,
            quantity: qty,
            subtotal: price * qty,
            category: service.category || null,
            type: "Service",
            isLocked: false
          };
        } else if (ratecard) {
          const price = Number(ratecard.ServiceCharge || 0);
          return {
            serviceId: ratecard._id,
            serviceName: ratecard.rateCardName,
            description: ratecard.Description || "",
            price,
            quantity: qty,
            subtotal: price * qty,
            category: ratecard.category || null,
            type: "Ratecard",
            isLocked: false
          };
        } else {
          return {
            serviceId: null,
            serviceName: "Deleted Service",
            description: "",
            price: 0,
            quantity: qty,
            subtotal: 0,
            category: null,
            type: "Deleted",
            isLocked: false
          };
        }
      });
    }

    const serviceTotal = finalServices.reduce((acc, s) => acc + (s.subtotal || 0), 0);
    const finalAmount = serviceTotal + (Number(invoice.additionalCharge) || 0) - (Number(invoice.discount) || 0);

    return res.status(200).json({
      success: true,
      message: "Invoice fetched successfully",
      data: {
        invoiceId: invoice._id,
        userName: invoice.userName || "",
        userPhone: invoice.userPhone || "",
        services: finalServices,
        serviceTotal,
        additionalCharge: Number(invoice.additionalCharge) || 0,
        discount: Number(invoice.discount) || 0,
        finalAmount,
        createdAt: invoice.createdAt,
        isFrozen
      }
    });

  } catch (error) {
    console.error("Get Invoice Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message
    });
  }
};

const {Ratecard} = require("../model/ratecard.model");
// update direct invoice
// ✅ Update Direct Invoice with Ratecard + Service + Category
const updateDirectInvoice = async (req, res) => {
  try {
    let {
      _id,
      addServiceIDs = [],
      removeServiceIDs = [],
      updateServiceData = []
    } = req.body;

    // 📝 Convert strings to arrays/objects if needed
    if (typeof removeServiceIDs === "string") {
      removeServiceIDs = removeServiceIDs.split(",").map(id => id.trim()).filter(Boolean);
    }
    if (typeof addServiceIDs === "string") {
      addServiceIDs = addServiceIDs.split(",").map(id => id.trim()).filter(Boolean);
    }
    if (typeof updateServiceData === "string") {
      updateServiceData = JSON.parse(updateServiceData);
    }

    // 🔍 Find Invoice
    const invoice = await DirectInvoice.findById(_id);
    if (!invoice) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }

    // 🗑 Remove services
    invoice.serviceID = invoice.serviceID.filter(
      service => !removeServiceIDs.includes(service.service.toString())
    );

    // 🔁 Update service quantities
    for (let update of updateServiceData) {
      const { service, quantity } = update;
      if (!service || isNaN(quantity) || quantity < 1) continue;

      const existingIndex = invoice.serviceID.findIndex(
        s => s.service.toString() === service
      );
      if (existingIndex !== -1) {
        invoice.serviceID[existingIndex].quantity = quantity;
      } else {
        invoice.serviceID.push({ service, quantity });
      }
    }

    // ➕ Add new services (default quantity = 1)
    for (let newServiceID of addServiceIDs) {
      const exists = invoice.serviceID.find(
        s => s.service.toString() === newServiceID
      );
      if (!exists) {
        invoice.serviceID.push({ service: newServiceID, quantity: 1 });
      }
    }

    // 💰 Recalculate Amount + Create Snapshot
    let totalAmount = 0;
    let serviceDetails = [];

    for (let item of invoice.serviceID) {
      const id = item.service.toString();
      const qty = item.quantity;

      // 🔍 Try Service
      let dbService = await Service.findById(id);
      if (dbService) {
        const price = parseFloat(dbService.price || 0);
        const subtotal = price * qty;
        totalAmount += subtotal;

        serviceDetails.push({
          serviceId: id,
          serviceName: dbService.serviceName,
          price,
          quantity: qty,
          subtotal,
          category: dbService.category || null,
          type: "Service",
        });
        continue;
      }

      // 🔍 Try Ratecard
      let ratecard = await Ratecard.findById(id);
      if (ratecard) {
        const price = parseFloat(ratecard.ServiceCharge || 0);
        const subtotal = price * qty;
        totalAmount += subtotal;

        serviceDetails.push({
          serviceId: id,
          serviceName: ratecard.rateCardName,
          description: ratecard.Description || "",
          price,
          quantity: qty,
          subtotal,
          category: ratecard.category || null,
          type: "Ratecard",
        });
      }
    }

    // 🔄 Save final snapshot in invoice
    invoice.amount = totalAmount;
    invoice.snapshot = {
      services: serviceDetails,
      amount: totalAmount,
      updatedAt: new Date(),
    };

    await invoice.save();

    // 📦 Final Response
    return res.status(200).json({
      success: true,
      message: "Invoice updated successfully",
      data: {
        invoiceId: invoice._id,
        amount: invoice.amount,
        createdAt: invoice.createdAt,
        updatedAt: invoice.updatedAt,
        snapshot: invoice.snapshot,
      },
    });
  } catch (error) {
    console.error("Update Invoice Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};


// Update Direct invoice Discount or Additional Charge
const updateDirectInvoiceChargesAndDiscount = async (req, res) => {
    try {
        const _id = req.body.invoiceId;
        const additionalCharge = Number(req.body.additionalCharge || 0);
        const discount = Number(req.body.discount || 0);

        const invoice = await DirectInvoice.findById(_id).populate('serviceID.service', 'price');

        if (!invoice) {
            return res.status(404).json({ success: false, message: 'Invoice not found' });
        }

        const baseTotal = invoice.serviceID.reduce((sum, item) => {
            const price = Number(item.service?.price || 0);
            return sum + (price * item.quantity);
        }, 0);

        const finalAmount = baseTotal + additionalCharge - discount;

        invoice.additionalCharge = additionalCharge;
        invoice.discount = discount;
        invoice.amount = finalAmount;

        await invoice.save();

        return res.status(200).json({
            success: true,
            message: 'Invoice updated with additional charge and discount',
            invoice
        });

    } catch (error) {
        console.error('Error updating charges:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

const { Category } = require("../model/category.model");
const completedDirectInvoiceList = async (req, res) => {
  try {
    const shopID = req.user?._id || req.body.shopID;

    if (!shopID || !mongoose.Types.ObjectId.isValid(shopID)) {
      return res.status(400).json({
        success: false,
        message: "Valid Shop ID is required.",
      });
    }

    const invoices = await DirectInvoice.find({ shopID })
      .sort({ createdAt: -1 })
      .lean();

    if (!invoices || invoices.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No invoices found",
      });
    }

    // Collect all service/ratecard IDs to fetch categories
    const allIds = invoices.flatMap((inv) =>
      (inv.serviceID || []).map((s) => s.service?.toString() || s.ratecard?.toString())
    );

    const [services, ratecards] = await Promise.all([
      Service.find({ _id: { $in: allIds } }).lean(),
      Ratecard.find({ _id: { $in: allIds } }).lean(),
    ]);

    const serviceMap = {};
    services.forEach((s) => (serviceMap[s._id.toString()] = s));

    const ratecardMap = {};
    ratecards.forEach((r) => (ratecardMap[r._id.toString()] = r));

    // Fetch all categories
    const categoryIds = [
      ...new Set(
        [
          ...services.map((s) => s.category?.toString()),
          ...ratecards.map((r) => r.category?.toString()),
        ].filter(Boolean)
      ),
    ];

    const categories = await Category.find({ _id: { $in: categoryIds } }).lean();
    const categoryMap = {};
    categories.forEach((c) => (categoryMap[c._id.toString()] = c.categoryName));

    let totalEarning = 0;
    let totalTask = 0;
    const groupedByDate = {};

    for (const inv of invoices) {
      if (inv.status !== "Completed") continue;

      let servicesFormatted = [];
      let serviceTotal = 0;
      let isFrozen = false;

      if (inv.completedSnapshot && inv.completedSnapshot.isFinal) {
        // ✅ Use frozen snapshot exactly
        servicesFormatted = (inv.completedSnapshot.services || []).map((s) => ({
          ...s,
          isLocked: true,
        }));
        serviceTotal = inv.completedSnapshot.amount || 0;
        isFrozen = true;
      } else {
        // ❌ Build snapshot dynamically
        for (const item of inv.serviceID || []) {
          const id = item.service?.toString() || item.ratecard?.toString();
          const qty = Number(item.quantity || 1);

          const service = serviceMap[id];
          const ratecard = ratecardMap[id];

          let serviceName = "Deleted Service";
          let price = 0;
          let categoryId = null;
          let type = "Deleted";

          if (service) {
            serviceName = service.serviceName;
            price = Number(service.price || 0);
            categoryId = service.category?.toString() || null;
            type = "Service";
          } else if (ratecard) {
            serviceName = ratecard.rateCardName || ratecard.Description || "Ratecard";
            price = Number(ratecard.ServiceCharge || 0);
            categoryId = ratecard.category?.toString() || null;
            type = "Ratecard";
          }

          const subtotal = price * qty;
          serviceTotal += subtotal;

          servicesFormatted.push({
            uuid: uuidv4(),
            serviceId: id,
            serviceName,
            description: service?.description || ratecard?.Description || "",
            price,
            quantity: qty,
            subtotal,
            category: categoryId
              ? { _id: categoryId, name: categoryMap[categoryId] || null }
              : null,
            type,
            isLocked: true,
          });
        }

        const additionalCharge = Number(inv.additionalCharge || 0);
        const discount = Number(inv.discount || 0);
        const finalAmount = serviceTotal + additionalCharge - discount;

        // 🔒 Freeze snapshot
        await DirectInvoice.findByIdAndUpdate(inv._id, {
          completedSnapshot: {
            services: servicesFormatted,
            amount: finalAmount,
            frozenAt: new Date(),
            isFinal: true,
          },
        });

        serviceTotal = finalAmount;
        isFrozen = true;
      }

      totalEarning += serviceTotal;
      totalTask += 1;

      const dateKey = new Date(inv.createdAt).toISOString().split("T")[0];
      if (!groupedByDate[dateKey]) groupedByDate[dateKey] = [];

      groupedByDate[dateKey].push({
        invoiceId: inv._id,
        userName: inv.userName || "",
        userPhone: inv.userPhone || "",
        services: servicesFormatted,
        serviceTotal,
        additionalCharge: Number(inv.additionalCharge || 0),
        discount: Number(inv.discount || 0),
        finalAmount: serviceTotal,
        createdAt: inv.createdAt,
        isFrozen,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Completed direct invoices fetched successfully (datewise).",
      totalTask,
      totalEarning,
      data: groupedByDate,
    });
  } catch (error) {
    console.error("completedDirectInvoiceList error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const { v4: uuidv4 } = require("uuid");
const getShopInvoices = async (req, res) => {
  try {
    const shopID = req.body.shopID || req.user?._id;

    if (!shopID || !mongoose.Types.ObjectId.isValid(shopID)) {
      return res.status(400).json({
        success: false,
        message: "Valid Shop ID is required.",
      });
    }

    // Fetch all invoices for this shop
    const invoices = await DirectInvoice.find({ shopID })
      .sort({ createdAt: -1 })
      .lean();

    if (!invoices || invoices.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No invoices found",
      });
    }

    let completedTaskCount = 0;
    let pendingTaskCount = 0;
    let totalCompletedAmount = 0;
    let totalPendingAmount = 0;

    const shopInvoices = [];

    for (const inv of invoices) {
      let servicesFormatted = [];
      let totalAmount = 0;
      let isFrozen = false;

      if (inv.completedSnapshot && inv.completedSnapshot.services?.length) {
        // Use frozen snapshot for completed
        servicesFormatted = inv.completedSnapshot.services.map((s) => ({
          ...s,
          isLocked: true,
        }));
        totalAmount = inv.completedSnapshot.amount || 0;
        isFrozen = true;
      } else {
        // Pending invoice, build data dynamically
        for (const item of inv.serviceID || []) {
          const serviceId = item.service;
          let service = await Service.findById(serviceId).lean();
          let ratecard = null;
          if (!service) ratecard = await Ratecard.findById(serviceId).lean();

          const qty = Number(item.quantity || 1);
          let price = 0;
          let subtotal = 0;
          let serviceName = "Deleted Service";
          let type = "Deleted";
          let category = null;

          if (service) {
            price = Number(service.price || 0);
            subtotal = price * qty;
            serviceName = service.serviceName;
            category = service.category || null;
            type = "Service";
          } else if (ratecard) {
            price = Number(ratecard.ServiceCharge || 0);
            subtotal = price * qty;
            serviceName = ratecard.rateCardName;
            category = ratecard.category || null;
            type = "Ratecard";
          }

          totalAmount += subtotal;

          servicesFormatted.push({
            uuid: uuidv4(),
            serviceId,
            serviceName,
            description: service?.description || ratecard?.Description || "",
            price,
            quantity: qty,
            subtotal,
            category,
            type,
          });
        }

        // Apply additionalCharge & discount
        totalAmount += Number(inv.additionalCharge || 0);
        totalAmount -= Number(inv.discount || 0);
      }

      if (inv.status === "Completed") {
        completedTaskCount += 1;
        totalCompletedAmount += totalAmount;
      } else {
        pendingTaskCount += 1;
        totalPendingAmount += totalAmount;
      }

      shopInvoices.push({
        invoiceId: inv._id,
        status: inv.status,
        shopID: inv.shopID,
        userName: inv.userName || "",
        userPhone: inv.userPhone || "",
        services: servicesFormatted,
        serviceTotal: totalAmount,
        additionalCharge: Number(inv.additionalCharge || 0),
        discount: Number(inv.discount || 0),
        finalAmount: totalAmount,
        createdAt: inv.createdAt,
        updatedAt: inv.updatedAt,
        isFrozen,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Invoices fetched successfully",
      totalCompletedTask: completedTaskCount,
      totalPendingTask: pendingTaskCount,
      totalCompletedAmount,
      totalPendingAmount,
      data: shopInvoices,
    });
  } catch (error) {
    console.error("getShopInvoices error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

const completeInvoice = async (req, res) => {
  try {
    const { invoiceId } = req.body;

    if (!invoiceId || !mongoose.Types.ObjectId.isValid(invoiceId)) {
      return res.status(400).json({
        success: false,
        message: "Valid Invoice ID is required",
      });
    }

    // Find invoice
    const invoice = await DirectInvoice.findById(invoiceId);
    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    if (invoice.status === "Completed") {
      return res.status(400).json({
        success: false,
        message: "Invoice is already completed",
      });
    }

    // Build snapshot
    const servicesFormatted = [];
    let totalAmount = 0;

    for (const item of invoice.serviceID || []) {
      const serviceId = item.service;
      let service = await Service.findById(serviceId).lean();
      let ratecard = null;
      if (!service) ratecard = await Ratecard.findById(serviceId).lean();

      const qty = Number(item.quantity || 1);
      let price = 0;
      let subtotal = 0;
      let serviceName = "Deleted Service";
      let type = "Deleted";
      let category = null;

      if (service) {
        price = Number(service.price || 0);
        subtotal = price * qty;
        serviceName = service.serviceName;
        category = service.category || null;
        type = "Service";
      } else if (ratecard) {
        price = Number(ratecard.ServiceCharge || 0);
        subtotal = price * qty;
        serviceName = ratecard.rateCardName;
        category = ratecard.category || null;
        type = "Ratecard";
      }

      totalAmount += subtotal;

      servicesFormatted.push({
        uuid: uuidv4(),
        serviceId,
        serviceName,
        description: service?.description || ratecard?.Description || "",
        price,
        quantity: qty,
        subtotal,
        category,
        type,
      });
    }

    // Add additionalCharge & discount
    totalAmount += Number(invoice.additionalCharge || 0);
    totalAmount -= Number(invoice.discount || 0);

    // Update invoice: status = Completed + frozen snapshot
    invoice.status = "Completed";
    invoice.completedSnapshot = {
      services: servicesFormatted,
      amount: totalAmount,
      frozenAt: new Date(),
      isFinal: true,
    };

    await invoice.save();

    return res.status(200).json({
      success: true,
      message: "Invoice marked as completed and snapshot created successfully",
      invoice,
    });
  } catch (error) {
    console.error("completeInvoice error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};


module.exports = { createInvoiceWithoutBooking,getShopInvoices, completeInvoice ,getDirectInvoice, updateDirectInvoice, updateDirectInvoiceChargesAndDiscount ,completedDirectInvoiceList}
