const mongoose = require("mongoose");
const { Service } = require("../model/service.model");
const { Freelancer } = require("../model/freelancer.model");

//Add Service
const addServiceByCategory = async (req, res) => {
  try {
    const { serviceName, price, category } = req.body;

    if (!serviceName || !price || !category) {
      return res.status(400).json({ success: false, message: "All fields are required." });
    }

    // 1️⃣ Create Admin master service
    const adminService = await Service.create({
      serviceName,
      price,
      category,
      addedBy: "admin",
      createdBy: "admin",
      isDefault: true,
      isCloned: false,
      defaultClone: false,
    });

    // 2️⃣ Get all vendors/shops
    const vendors = await Freelancer.find({});
    if (vendors.length > 0) {
      const clonedServices = vendors.map((vendor) => ({
        serviceName,
        price,
        category,
        shopId: vendor._id, // 🔹 Correct reference to vendor/shop
        addedBy: "admin",
        createdBy: "admin",
        isCloned: true,
        clonedFrom: adminService._id,
        defaultClone: true,
      }));

      await Service.insertMany(clonedServices);
    }

    return res.status(200).json({
      success: true,
      message: "Service added & cloned successfully.",
      data: adminService,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error adding service.",
      error: error.message,
    });
  }
};
// const addVendorServiceOnly = async (req, res) => {
//   try {
//     const { serviceName, price, categoryId, shopId } = req.body;

//     if (!serviceName || !price || !categoryId || !shopId) {
//       return res.status(400).json({
//         success: false,
//         message: "serviceName, price, categoryId, and shopId are required.",
//       });
//     }

//     const newService = new Service({
//       serviceName,
//       price,
//       category: new mongoose.Types.ObjectId(categoryId),
//       shopId: new mongoose.Types.ObjectId(shopId),
//       visibleInCategory: true, // ✅ Always false — hidden globally
//     });

//     await newService.save();

//     res.status(201).json({
//       success: true,
//       message: "Vendor-only service added successfully.",
//       data: newService,
//     });
//   } catch (error) {
//     console.error("Add Vendor Service Error:", error);
//     res.status(500).json({
//       success: false,
//       message: "Internal server error while adding vendor service.",
//       error: error.message,
//     });
//   }
// };


//Get Service
const getService = async (req, res) => {
  try {
    const services = await Service.find({})
      .populate("shopId", "shopName") // shop/freelancer nu name
      .populate("category", "categoryName categoryImage"); // category nu name & image

    if (!services || services.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No services found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Services retrieved successfully.",
      data: services,
    });
  } catch (error) {
    console.error("Error in getService:", error);
    return res.status(500).json({
      success: false,
      message: "Error while fetching services.",
      error: error.message,
    });
  }
};

//Get Service By Shop
const getServicebyShop = async (req, res) => {
    try {
        const shopId = req.user._id

        const services = await Service.find({ shopId })
            .populate("category")
            .populate("shopId")
            .lean();

        if (!services.length) {
            return res.status(400).json({ success: false, message: "No services found for this category." });
        }

        const modifiedServices = services.map(service => ({
            _id: service._id,
            serviceName: service.serviceName,
            price: service.price,
            category: service.category.categoryName,
            shopName: service.shopId.shopName,
            createdAt: service.createdAt,
            updatedAt: service.updatedAt
        }));

        res.status(200).json({
            success: true,
            message: "Services retrieved successfully.",
            data: modifiedServices
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error in code.",
            error: error.message
        });
    }
};



const addVendorServiceOnly = async (req, res) => {
  try {
    const { serviceName, price, categoryId, shopId } = req.body;

    // Basic validation
    if (!serviceName || !price || !categoryId || !shopId) {
      return res.status(400).json({
        success: false,
        message: "serviceName, price, categoryId, and shopId are required.",
      });
    }

    // Create new vendor-specific service
    const newService = new Service({
      serviceName,
      price,
      category: new mongoose.Types.ObjectId(categoryId),
      shopId: new mongoose.Types.ObjectId(shopId),
      addedBy: "vendor",
      visibleInCategory: true, // ✅ explicitly mark visible
      isCloned: true           // ✅ so it appears in getServiceByCategoryAndVendor
    });

    // Save to DB
    await newService.save();

    res.status(201).json({
      success: true,
      message: "Vendor-only service added successfully.",
      data: newService,
    });
  } catch (error) {
    console.error("Add Vendor Service Error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error while adding vendor service.",
      error: error.message,
    });
  }
};





//getServiceByCategoryAndVendor
const Vendor = require("../model/vendorassign.model"); // ✅ Add this line

//getServiceByCategoryAndVendor
const cloneServicesToNewVendor = async (vendorId) => {
  try {
    // 1️⃣ Find all admin-created master services
    const adminServices = await Service.find({ createdBy: "admin", isCloned: false });

    if (!adminServices.length) {
      console.log("No admin services found to clone.");
      return;
    }

    // 2️⃣ Prepare cloned documents
    const clonedServices = adminServices.map(service => ({
      serviceName: service.serviceName,
      price: service.price,
      category: service.category,
      description: service.description,
      createdBy: "vendor",
      isCloned: true,
      shopId: vendorId
    }));

    // 3️⃣ Insert into Service collection
    await Service.insertMany(clonedServices);
    console.log(`✅ Cloned ${clonedServices.length} services to vendor ${vendorId}`);
  } catch (err) {
    console.error("Error in cloneServicesToNewVendor:", err);
  }
};


// 🔹 API: Get services by category & vendor/admin
const getServiceByCategoryAndVendor = async (req, res) => {
  try {
    const { categoryId, shopId } = req.body;

    if (!categoryId) {
      return res.status(400).json({
        success: false,
        message: "Category ID is required.",
      });
    }

    let services = [];

    if (shopId) {
      // 1️⃣ Get vendor-specific services (personal clones)
      let vendorServices = await Service.find({
        category: categoryId,
        shopId: shopId
      })
        .populate("category", "categoryName categoryImage")
        .populate("shopId", "shopName email");

      // 2️⃣ If vendor has NO clones yet, clone all admin master services
      if (!vendorServices.length) {
        const adminMasterServices = await Service.find({
          category: categoryId,
          createdBy: "admin",
          isCloned: false
        });

        // clone each admin service for this vendor
        const clones = adminMasterServices.map(adminService => {
          return {
            ...adminService.toObject(),
            _id: undefined, // new document
            shopId: shopId,
            isCloned: true,
            createdBy: "vendor",
            originalServiceId: adminService._id // keep reference if needed
          };
        });

        // insert clones into DB
        await Service.insertMany(clones);

        // re-fetch vendor services (now they exist)
        vendorServices = await Service.find({
          category: categoryId,
          shopId: shopId
        })
          .populate("category", "categoryName categoryImage")
          .populate("shopId", "shopName email");
      }

      // ✅ vendor only sees their own services (never admin master)
      services = vendorServices;
    } else {
      // 🔹 Only admin services (general view, no vendor)
      services = await Service.find({
        category: categoryId,
        createdBy: "admin",
        isCloned: false
      })
        .populate("category", "categoryName categoryImage");
    }

    if (!services.length) {
      return res.status(404).json({
        success: false,
        message: "No services found for this category/shop.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Services retrieved successfully.",
      totalServices: services.length,
      data: services,
    });
  } catch (error) {
    console.error("Error in getServiceByCategoryAndVendor:", error);
    res.status(500).json({
      success: false,
      message: "Error retrieving services.",
      error: error.message,
    });
  }
};




const {Category} = require("../model/category.model");


// const getServicebyCategory = async (req, res) => {
// const getServicebyCategory = async (req, res) => {
const getServicebyCategory = async (req, res) => {
  try {
    const { categoryId, shopId } = req.body;

    if (!categoryId) {
      return res.status(400).json({
        success: false,
        message: "Category ID is required.",
      });
    }

    let services = [];

    if (shopId) {
      // 1️⃣ Get vendor-specific services (personal clones)
      let vendorServices = await Service.find({
        category: categoryId,
        shopId: shopId
      })
        .populate("category", "categoryName categoryImage")
        .populate("shopId", "shopName email");

      // 2️⃣ If vendor has NO clones yet, clone all admin master services
      if (!vendorServices.length) {
        const adminMasterServices = await Service.find({
          category: categoryId,
          createdBy: "admin",
          isCloned: false
        });

        // clone each admin service for this vendor
        const clones = adminMasterServices.map(adminService => {
          return {
            ...adminService.toObject(),
            _id: undefined, // new document
            shopId: shopId,
            isCloned: true,
            createdBy: "vendor",
            originalServiceId: adminService._id // keep reference if needed
          };
        });

        // insert clones into DB
        await Service.insertMany(clones);

        // re-fetch vendor services (now they exist)
        vendorServices = await Service.find({
          category: categoryId,
          shopId: shopId
        })
          .populate("category", "categoryName categoryImage")
          .populate("shopId", "shopName email");
      }

      // ✅ vendor only sees their own services (never admin master)
      services = vendorServices;
    } else {
      // 🔹 Only admin services (general view, no vendor)
      services = await Service.find({
        category: categoryId,
        createdBy: "admin",
        isCloned: false
      })
        .populate("category", "categoryName categoryImage");
    }

    if (!services.length) {
      return res.status(404).json({
        success: false,
        message: "No services found for this category/shop.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Services retrieved successfully.",
      totalServices: services.length,
      data: services,
    });
  } catch (error) {
    console.error("Error in getServiceByCategoryAndVendor:", error);
    res.status(500).json({
      success: false,
      message: "Error retrieving services.",
      error: error.message,
    });
  }
};


//Get service By Category
// const getServicebyCategory = async (req, res) => {
//   try {
//     const { category } = req.body;

//     if (!category || !mongoose.Types.ObjectId.isValid(category)) {
//       return res.status(400).json({
//         success: false,
//         message: "Valid category ID is required.",
//       });
//     }

//     // ✅ Exclude vendor-added services
//     const services = await Service.find({
//       category: new mongoose.Types.ObjectId(category),
//       visibleInCategory: false,                    
//     }).populate("category");

//     if (!services || services.length === 0) {
//       return res.status(404).json({
//         success: false,
//         message: "No admin services found for this category.",
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Admin services retrieved successfully.",
//       data: services.reverse(),
//     });

//   } catch (error) {
//     console.error("Error in getServicebyCategory:", error.message);
//     return res.status(500).json({
//       success: false,
//       message: "Error retrieving services.",
//       error: error.message,
//     });
//   }
// };

//UpDate Service
const updateService = async (req, res) => {
    try {
        const serviceId = req.params.id;
        const updateData = req.body;

        const data = await Service.findByIdAndUpdate(serviceId, updateData, { new: true });

        if (data) {
            return res.json({
                success: true,
                message: "Data Updated.",
                data: data
            });
        } else {
            return res.json({
                success: false,
                message: "Data not updated."
            });
        }
    } catch (error) {
        return res.json({
            success: false,
            message: "Error in code.",
            error: error.message
        });
    }
};


//Delete Service
const deleteService = async (req, res) => {
    try {
        const serviceId = req.body.serviceId;

        if (!serviceId) {
            return res.status(400).json({
                success: false,
                message: "Service ID is required."
            });
        }

        const data = await Service.findByIdAndDelete(serviceId);

        if (data) {
            return res.json({
                success: true,
                message: "Service Deleted.",
                deletedData: data
            });
        } else {
            return res.status(404).json({
                success: false,
                message: "Service not found."
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error in code.",
            error: error.message
        });
    }
};

// controllers/service.controller.js
const addMultipleServices = async (req, res) => {
  try {
    const services = req.body.services;

    const addedServices = [];

    for (const service of services) {
      const { category, serviceId, quantity, price } = service;

      const existingService = await Service.findOne({
        category,
        serviceId,
      });

      if (existingService) {
        existingService.quantity += quantity;
        existingService.price = price; // Optional: confirm if you want to override price
        await existingService.save();
        addedServices.push(existingService);
      } else {
        const newService = new Service({
          category,
          serviceId,
          quantity,
          price,
        });
        await newService.save();
        addedServices.push(newService);
      }
    }

    res.status(200).json({
      success: true,
      message: "Services added successfully",
      services: addedServices,
    });
  } catch (error) {
    console.error("Error adding services:", error);
    res.status(500).json({
      success: false,
      message: "Failed to add services",
      error: error.message,
    });
  }
};


  const updateVendorService = async (req, res) => {
  try {
    const { id } = req.params; // service _id URL mathi lidhu
    const updates = req.body; // body mathi fields lidha

    // validate ObjectId
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Valid service _id is required." });
    }

    // find and update
    const service = await Service.findOneAndUpdate(
      { _id: id, addedBy: "vendor" }, // vendor services j update thase
      { $set: updates },
      { new: true }
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found or not authorized.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Service updated successfully",
      data: service,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating service.",
      error: error.message,
    });
  }
};

// DELETE Vendor Service
const deleteVendorService = async (req, res) => {
  try {
    const { id } = req.params; // service _id URL mathi lidhu

    // validate ObjectId
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Valid service _id is required." });
    }

    // find and delete
    const service = await Service.findOneAndDelete({
      _id: id,
      addedBy: "vendor", // only vendor services delete
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found or not authorized.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Service deleted successfully",
      data: service,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting service.",
      error: error.message,
    });
  }
};

const updateMultipleServices = async (req, res) => {
  try {
    const { serviceIds, serviceName, price } = req.body;

    if (!serviceIds || !Array.isArray(serviceIds)) {
      return res.status(400).json({ success: false, message: "serviceIds must be an array" });
    }

    const updateFields = {};
    if (serviceName) updateFields.serviceName = serviceName;
    if (price) updateFields.price = price;

    const result = await Service.updateMany(
      { _id: { $in: serviceIds } },
      { $set: updateFields }
    );

    res.json({
      success: true,
      message: `${result.modifiedCount} services updated successfully`,
    });
  } catch (err) {
    console.error("Bulk update error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};






module.exports = { addServiceByCategory,updateMultipleServices,cloneServicesToNewVendor,getServiceByCategoryAndVendor,updateVendorService ,deleteVendorService ,addVendorServiceOnly,getService, getServicebyShop, getServicebyCategory, updateService, deleteService , addMultipleServices} 