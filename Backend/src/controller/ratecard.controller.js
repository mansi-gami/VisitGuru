const { Ratecard } = require('../model/ratecard.model')
const mongoose = require('mongoose');
const {Freelancer} = require('../model/freelancer.model');

//Add RateCard
// const addRateCard = async (req, res) => {
//     try {
//         const { shopId, Description, ServiceCharge, serviceName, category } = req.body;

//         if (Array.isArray(shopId)) {
//             // If multiple shop IDs (All Vendors case)
//             const insertData = shopId.map((id) => ({
//                 shopId: id,
//                 Description,
//                 ServiceCharge,
//                 serviceName,
//                 category,
//             }));

//             await Ratecard.insertMany(insertData);

//             return res.json({
//                 success: true,
//                 message: "Rate Cards Added for All Vendors Successfully."
//             });

//         } else {
//             // Single vendor case
//             const ratecard = await Ratecard.create({
//                 shopId,
//                 Description,
//                 ServiceCharge,
//                 serviceName,
//                 category,
//             });

//             if (ratecard) {
//                 return res.json({
//                     success: true,
//                     message: "Rate Card Added Successfully."
//                 });
//             }
//         }

//     } catch (error) {
//         return res.json({
//             success: false,
//             message: "Error in code.",
//             error: error.message
//         });
//     }
// };

// Add RateCard
const addRateCard = async (req, res) => {
  try {
    const { Description, ServiceCharge, serviceName, category } = req.body;

    if (!Description || !ServiceCharge || !category) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    // ðŸ”¹ Admin master ratecard create with flag
    const defaultRatecard = await Ratecard.create({
      Description,
      ServiceCharge,
      serviceName,
      category,
      shopId: null,
      isDefault: true,
      createdBy: "admin",
      flag: "ADMIN_MASTER",  // âœ… flag added
    });

    const vendors = await Freelancer.find({}, "_id");

    const clonedRatecards = vendors.map((vendor) => ({
      Description,
      ServiceCharge,
      serviceName,
      category,
      shopId: vendor._id,
      isDefault: false,
      createdBy: "vendor",
      clonedFrom: defaultRatecard._id,
      flag: "CLONED_VENDOR", // âœ… cloned vendor flag
    }));

    await Ratecard.insertMany(clonedRatecards);

    return res.status(201).json({
      success: true,
      message: "Ratecard created and cloned for all vendors",
      data: defaultRatecard,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};



// Get Rate Card
const getRatecard = async (req, res) => {
  try {
    const vendorId = req.user?._id;
    const isFirstTime = req.query.firstTime === "true"; // optional param

    if (!vendorId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized Access"
      });
    }

    // 🔹 Fetch vendor's cloned + own ratecards
    let vendorCards = await Ratecard.find({
      shopId: vendorId,
      $or: [{ isDefault: false }, { createdBy: "vendor" }]
    })
      .populate("serviceName", "serviceName")
      .populate("category", "categoryName");

    // 🔹 If first time OR vendor has no ratecards → clone admin defaults
    if (isFirstTime || !vendorCards || vendorCards.length === 0) {
      const adminCards = await Ratecard.find({ isDefault: true });

      if (adminCards.length > 0) {
        const clonedCards = [];

        for (let card of adminCards) {
          const exists = await Ratecard.findOne({
            shopId: vendorId,
            category: card.category,
            Description: card.Description,
            ServiceCharge: card.ServiceCharge,
          });

          if (!exists) {
            clonedCards.push({
              shopId: vendorId,
              serviceName: card.serviceName,
              category: card.category,
              Description: card.Description,
              ServiceCharge: card.ServiceCharge,
              isDefault: false,
              isCloned: true,
              createdBy: "vendor",
              flag: "CLONED_VENDOR",
            });
          }
        }

        if (clonedCards.length > 0) {
          const inserted = await Ratecard.insertMany(clonedCards);
          vendorCards = [...vendorCards, ...inserted];
        }
      }
    }

    // 🔹 Remove duplicates from response (just in case)
    const uniqueCards = vendorCards.filter(
      (v, i, arr) =>
        i ===
        arr.findIndex(
          (t) =>
            t.Description === v.Description &&
            t.ServiceCharge === v.ServiceCharge &&
            t.category._id.toString() === v.category._id.toString()
        )
    );

    return res.status(200).json({
      success: true,
      message: "Vendor ratecards fetched successfully",
      totalRatecards: uniqueCards.length,
      data: uniqueCards
    });

  } catch (error) {
    console.error("Error in getVendorOwnRateCard:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message
    });
  }
};




//Get Rate Card For Admin


const getRatecardforAdmin = async (req, res) => {
  try {
    const { category, serviceName, shopId } = req.body;

    // Validate inputs
    if (!category || !serviceName || !shopId) {
      return res.json({
        success: false,
        message: "Please select required fields"
      });
    }

    // Convert to ObjectId safely
    const categoryObjId = mongoose.Types.ObjectId.isValid(category)
      ? new mongoose.Types.ObjectId(category)
      : null;
    const serviceNameObjId = mongoose.Types.ObjectId.isValid(serviceName)
      ? new mongoose.Types.ObjectId(serviceName)
      : null;
    const shopIdObjId = mongoose.Types.ObjectId.isValid(shopId)
      ? new mongoose.Types.ObjectId(shopId)
      : null;

    if (!categoryObjId || !serviceNameObjId || !shopIdObjId) {
      return res.json({
        success: false,
        message: "Invalid ObjectId provided"
      });
    }

    // Fetch ratecard data
    const ratecardData = await Ratecard.find({
      shopId: shopIdObjId,
      category: categoryObjId,
      serviceName: serviceNameObjId
    })
      .populate({ path: "serviceName", select: "serviceName _id" })
      .populate({ path: "shopId", select: "shopName" })
      .populate({ path: "category", select: "categoryName" });

    if (ratecardData.length > 0) {
      const formattedData = ratecardData.map(item => ({
        Description: item.Description,
        ServiceCharge: item.ServiceCharge,
        serviceName: item.serviceName ? item.serviceName.serviceName : "N/A",
        shopName: item.shopId ? item.shopId.shopName : "N/A",
        categoryName: item.category ? item.category.categoryName : "N/A"
      }));

      return res.json({
        success: true,
        message: "Data found successfully",
        data: formattedData
      });
    } else {
      return res.json({
        success: false,
        message: "No data found"
      });
    }
  } catch (error) {
    return res.json({
      success: false,
      message: "Error in code",
      error: error.message
    });
  }
};


const findratecard = async (req, res) => {
    try {
        const ratecard = await Ratecard.find({})
            .populate({ path: 'serviceName' })
            .populate({ path: 'category', select: 'categoryName _id' })
            .populate({ path: 'shopId' })

        return res.json({
            success: true,
            message: "Data Get",
            data: ratecard
        });

    } catch (error) {
        return res.json({
            success: false,
            message: "Error in code.",
            error: error.message
        });
    }
};

//Update Rate Card
const updateRateCard = async (req, res) => {
  try {
    const { _id, shopId, ServiceCharge, Description } = req.body;

    // -----------------------------
    // Validate required fields
    // -----------------------------
    if (!_id) {
      return res.status(400).json({
        success: false,
        message: "Rate card ID (_id) is required.",
      });
    }

    if (!shopId || !mongoose.Types.ObjectId.isValid(shopId)) {
      return res.status(400).json({
        success: false,
        message: "Valid shopId is required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Rate Card ID format.",
      });
    }

    // -----------------------------
    // Prepare update fields
    // -----------------------------
    const updateFields = {};
    if (ServiceCharge !== undefined) updateFields.ServiceCharge = ServiceCharge;
    if (Description !== undefined) updateFields.Description = Description;

    // -----------------------------
    // Update only vendor-specific rate card
    // -----------------------------
    const updatedCard = await Ratecard.findOneAndUpdate(
      { _id, shopId }, // ensure shopId matches
      { $set: updateFields },
      { new: true }
    )
      .populate("serviceName", "serviceName price")
      .populate("category", "categoryName");

    if (!updatedCard) {
      return res.status(404).json({
        success: false,
        message: "Rate Card not found for the given ID and shopId.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Rate Card Updated Successfully.",
      data: updatedCard,
    });
  } catch (error) {
    console.error("Error updating rate card:", error);
    return res.status(500).json({
      success: false,
      message: "Error updating rate card.",
      error: error.message,
    });
  }
};



//Delete Rate Card
const deleteRatecard = async (req, res) => {
    try {
        const _id = req.body._id

        const data = await Ratecard.findByIdAndDelete(_id)

        if (data) {
            return res.json({
                success: true,
                message: "Rate Card Deleted Successfully."
            })
        } else {
            return res.json({
                success: true,
                message: "Rate Card is required."
            })
        }
    } catch (error) {
        return res.json({
            success: false,
            message: "Error in code."
        })
    }
}



// Add RateCard (Vendor Own Only) â€” Removed serviceName
const addVendorRateCard = async (req, res) => {
  try {
    const { shopId, Description, ServiceCharge, category } = req.body;

    // Validation
    if (!shopId || !Description || !ServiceCharge || !category) {
      return res.status(400).json({ success: false, message: "Required fields missing." });
    }

    // Create ratecard
    const newRatecard = await Ratecard.create({
      shopId,
      Description,      // used as service name / description
      ServiceCharge,
      category,
      createdBy: "vendor",
      isDefault: false,
    });

    return res.status(201).json({
      success: true,
      message: "Vendor ratecard added successfully",
      data: newRatecard,
    });

  } catch (error) {
    console.error("addVendorRateCard error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};


// const getVendorOwnRateCard = async (req, res) => {
//   try {
//     const vendorId = req.user?._id;
//     const isFirstTime = req.query.firstTime === "true"; // optional query param

//     if (!vendorId) {
//       return res.status(401).json({
//         success: false,
//         message: "Unauthorized Access"
//       });
//     }

//     // 🔹 Fetch existing vendor rate cards (cloned or created by vendor)
//     let vendorCards = await Ratecard.find({
//       shopId: vendorId,
//       $or: [{ isCloned: true }, { createdBy: "vendor" }]
//     })
//       .populate("serviceName", "serviceName")
//       .populate("category", "categoryName");

//     // 🔹 Fetch admin defaults only if vendor has no ratecards or first time
//     if (isFirstTime || vendorCards.length === 0) {
//       const adminCards = await Ratecard.find({ isDefault: true });

//       if (adminCards.length > 0) {
//         const clonedCards = [];

//         for (let card of adminCards) {
//           // 🔹 Check if this admin card is already cloned for vendor
//           const exists = await Ratecard.findOne({
//             shopId: vendorId,
//             category: card.category,
//             Description: card.Description,
//             ServiceCharge: card.ServiceCharge,
//             flag: "CLONED_VENDOR"
//           });

//           if (!exists) {
//             clonedCards.push({
//               shopId: vendorId,
//               serviceName: card.serviceName,
//               category: card.category,
//               Description: card.Description,
//               ServiceCharge: card.ServiceCharge,
//               isDefault: false,
//               isCloned: true,
//               createdBy: "vendor",
//               flag: "CLONED_VENDOR"
//             });
//           }
//         }

//         if (clonedCards.length > 0) {
//           const inserted = await Ratecard.insertMany(clonedCards);
//           vendorCards = [...vendorCards, ...inserted];
//         }
//       }
//     }

//     // 🔹 Remove duplicates in response (safety check)
//     const uniqueCards = vendorCards.filter(
//       (v, i, arr) =>
//         i ===
//         arr.findIndex(
//           (t) =>
//             t.Description === v.Description &&
//             t.ServiceCharge === v.ServiceCharge &&
//             t.category._id.toString() === v.category._id.toString()
//         )
//     );

//     return res.status(200).json({
//       success: true,
//       message: "Vendor ratecards fetched successfully",
//       totalRatecards: uniqueCards.length,
//       data: uniqueCards
//     });

//   } catch (error) {
//     console.error("Error in getVendorOwnRateCard:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Internal Server Error",
//       error: error.message
//     });
//   }
// };
// const getVendorOwnRateCard = async (req, res) => {
//   try {
//     const vendorId = req.query.shopId || req.body.shopId;
//     const isFirstTime = req.query.firstTime === "true";
 
//     if (!vendorId) {
//       return res
//         .status(400)
//         .json({ success: false, message: "shopId is required" });
//     }
 
//     // 🔹 Fetch vendor rate cards (cloned or created by vendor)
//     let vendorCards = await Ratecard.find({
//       shopId: vendorId,
//       $or: [{ isCloned: true }, { createdBy: "vendor" }],
//     })
//       .populate("serviceName", "serviceName")
//       .populate("category", "categoryName");
 
//     // 🔹 Fetch admin defaults if first time or vendor has no cards
//     if (isFirstTime || vendorCards.length === 0) {
//       const adminCards = await Ratecard.find({ isDefault: true });
 
//       for (let adminCard of adminCards) {
//         // Check if a cloned card already exists for this vendor
//         const existingClone = await Ratecard.findOne({
//           shopId: vendorId,
//           category: adminCard.category,
//           Description: adminCard.Description,
//           flag: "CLONED_VENDOR",
//         });
 
//         if (existingClone) {
//           // ✅ If exists, update the existing cloned card
//           existingClone.ServiceCharge = adminCard.ServiceCharge;
//           existingClone.serviceName = adminCard.serviceName;
//           existingClone.isDefault = false;
//           existingClone.isCloned = true;
//           existingClone.createdBy = "vendor";
//           await existingClone.save();
//         } else {
//           // ✅ Else, create a new cloned card
//           const newClone = new Ratecard({
//             shopId: vendorId,
//             serviceName: adminCard.serviceName,
//             category: adminCard.category,
//             Description: adminCard.Description,
//             ServiceCharge: adminCard.ServiceCharge,
//             isDefault: false,
//             isCloned: true,
//             createdBy: "vendor",
//             flag: "CLONED_VENDOR",
//           });
//           await newClone.save();
//         }
//       }
 
//       // Refetch after cloning/updating
//       vendorCards = await Ratecard.find({
//         shopId: vendorId,
//         $or: [{ isCloned: true }, { createdBy: "vendor" }],
//       })
//         .populate("serviceName", "serviceName")
//         .populate("category", "categoryName");
//     }
 
//     // 🔹 Debug: log missing category cards
//     vendorCards.forEach((c) => {
//       if (!c.category) {
//         console.warn("Ratecard missing category:", c._id, c.Description);
//       }
//     });
 
//     // 🔹 Remove invalid docs (no category)
//     vendorCards = vendorCards.filter((card) => card.category);
 
//     // 🔹 Remove duplicates safely
//     const uniqueCards = vendorCards.filter(
//       (v, i, arr) =>
//         i ===
//         arr.findIndex(
//           (t) =>
//             t.Description === v.Description &&
//             t.ServiceCharge === v.ServiceCharge &&
//             t.category?._id?.toString() === v.category?._id?.toString()
//         )
//     );
 
//     return res.status(200).json({
//       success: true,
//       message: "Vendor ratecards fetched successfully",
//       totalRatecards: uniqueCards.length,
//       data: uniqueCards,
//     });
//   } catch (error) {
//     console.error("Error in getVendorOwnRateCard:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Internal Server Error",
//       error: error.message,
//     });
//   }
// };

//importtant

// const getVendorOwnRateCard = async (req, res) => {
//   try {
//     const vendorId = req.user?._id; // or from req.body.shopId
//     const shopId = req.body.shopId || vendorId;
//     const isFirstTime = req.query.firstTime === "true";

//     if (!shopId || !mongoose.Types.ObjectId.isValid(shopId)) {
//       return res.status(400).json({
//         success: false,
//         message: "Valid shopId is required",
//       });
//     }

//     // Fetch vendor-specific ratecards
//     let vendorCards = await Ratecard.find({
//       shopId,
//       $or: [
//         { createdBy: "vendor" },
//         { createdBy: "vendor_" },
//         { isCloned: true },
//       ],
//       isDefault: false,
//     })
//       .populate("serviceName", "serviceName price")
//       .populate("category", "categoryName");

//     // If first time or no ratecards exist, clone admin default
//     if (isFirstTime || vendorCards.length === 0 && !alreadyCloned) {
//       const adminCards = await Ratecard.find({ isDefault: true });

//       const clonedCards = [];

//       for (let card of adminCards) {
//         const exists = await Ratecard.findOne({
//           shopId,
//           clonedFrom: card._id,
//         });

//         if (!exists) {
//           clonedCards.push({
//             shopId,
//             serviceName: card.serviceName,
//             category: card.category,
//             Description: card.Description,
//             ServiceCharge: card.ServiceCharge,
//             isDefault: false,
//             isCloned: true,
//             createdBy: "vendor",
//             clonedFrom: card._id,
//             flag: "CLONED_VENDOR",
//           });
//         }
//       }

//       if (clonedCards.length > 0) {
//         const inserted = await Ratecard.insertMany(clonedCards);
//         vendorCards = [...vendorCards, ...inserted];
//       }
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Vendor ratecards fetched successfully",
//       totalRatecards: vendorCards.length,
//       data: vendorCards,
//     });
//   } catch (error) {
//     console.error("Error in getVendorOwnRateCard:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Internal Server Error",
//       error: error.message,
//     });
//   }
// };

const getVendorOwnRateCard = async (req, res) => {
  try {
    const vendorId = req.user?._id;
    const shopId = req.body.shopId || vendorId;
    const isFirstTime = req.query.firstTime === "true";

    if (!shopId || !mongoose.Types.ObjectId.isValid(shopId)) {
      return res.status(400).json({ success: false, message: "Valid shopId is required" });
    }

    // Fetch vendor-specific ratecards
    let vendorCards = await Ratecard.find({
      shopId,
      $or: [
        { createdBy: "vendor" },
        { createdBy: "vendor_" },
        { isCloned: true },
      ],
      isDefault: false,
    })
      .populate("serviceName", "serviceName price")
      .populate("category", "categoryName");

    // Check if vendor already has cloned ratecards
    const alreadyCloned = await Ratecard.findOne({ shopId, isCloned: true });

    // If first time or no ratecards exist AND vendor has not cloned yet, clone admin default
    if ((isFirstTime || vendorCards.length === 0) && !alreadyCloned) {
      const adminCards = await Ratecard.find({ isDefault: true });

      const clonedCards = adminCards.map(card => ({
        shopId,
        serviceName: card.serviceName,
        category: card.category,
        Description: card.Description,
        ServiceCharge: card.ServiceCharge,
        isDefault: false,
        isCloned: true,
        createdBy: "vendor",
        clonedFrom: card._id,
        flag: "CLONED_VENDOR",
      }));

      if (clonedCards.length > 0) {
        const inserted = await Ratecard.insertMany(clonedCards);
        vendorCards = [...vendorCards, ...inserted];
      }
    }

    return res.status(200).json({
      success: true,
      message: "Vendor ratecards fetched successfully",
      totalRatecards: vendorCards.length,
      data: vendorCards,
    });
  } catch (error) {
    console.error("Error in getVendorOwnRateCard:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};



// const getVendorOwnRateCard = async (req, res) => {
//   try {
//     const vendorId = req.query.shopId || req.body.shopId;
//     const categoryId = req.query.categoryId || req.body.categoryId;

//     if (!vendorId) {
//       return res.status(400).json({
//         success: false,
//         message: "shopId is required",
//       });
//     }

//     let query = { shopId: vendorId };
//     if (categoryId) query.category = categoryId;

//     // 1️⃣ Fetch only vendor’s cloned/created ratecards (NOT admin originals)
//     let vendorCards = await Ratecard.find(query)
//       .populate("serviceName", "serviceName")
//       .populate("category", "categoryName categoryImage")
//       .populate("shopId", "shopName email");

//     // 2️⃣ If vendor has NO ratecards → clone from admin defaults
//     if (!vendorCards.length) {
//       const adminQuery = { isDefault: true };
//       if (categoryId) adminQuery.category = categoryId;

//       const adminCards = await Ratecard.find(adminQuery);

//       if (adminCards.length > 0) {
//         const clones = adminCards.map((adminCard) => ({
//           shopId: vendorId,
//           serviceName: adminCard.serviceName,
//           category: adminCard.category,
//           Description: adminCard.Description,
//           ServiceCharge: adminCard.ServiceCharge,
//           visibleInCategory: false,
//           quantity: 1,
//           addedBy: "admin",
//           isDefault: false,          // 🚫 not default anymore
//           isCloned: true,            // ✅ vendor clone
//           defaultClone: true,
//           createdBy: "vendor",
//           clonedFrom: adminCard._id, // reference to admin
//           flag: "CLONED_VENDOR",
//         }));

//         await Ratecard.insertMany(clones);

//         vendorCards = await Ratecard.find(query)
//           .populate("serviceName", "serviceName")
//           .populate("category", "categoryName categoryImage")
//           .populate("shopId", "shopName email");
//       }
//     }

//     if (!vendorCards.length) {
//       return res.status(404).json({
//         success: false,
//         message: "No ratecards found for this vendor/category.",
//       });
//     }

//     // 3️⃣ Remove duplicates (ensure vendor sees only one clone per admin card)
//     const uniqueCards = vendorCards.filter(
//       (card, idx, arr) =>
//         idx ===
//         arr.findIndex(
//           (c) =>
//             c.Description === card.Description &&
//             c.ServiceCharge === card.ServiceCharge &&
//             String(c.category?._id) === String(card.category?._id)
//         )
//     );

//     return res.status(200).json({
//       success: true,
//       message: "Vendor ratecards fetched successfully.",
//       totalRatecards: uniqueCards.length,
//       data: uniqueCards,
//     });
//   } catch (error) {
//     console.error("Error in getVendorOwnRateCard:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Internal Server Error",
//       error: error.message,
//     });
//   }
// };



// Get Ratecard (Admin sees all, Vendor sees own)
const getAllRatecards = async (req, res) => {
  try {
    const ratecards = await Ratecard.find({})
      .populate({ path: 'serviceName', select: 'serviceName' })
      .populate({ path: 'category', select: 'categoryName' })
      .populate({ path: 'shopId', select: 'shopName' });

    return res.json({
      success: true,
      message: "All Ratecards fetched successfully",
      data: ratecards
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message
    });
  }
};

const updateVendorRateCard = async (req, res) => {
  try {
    const { ratecardId } = req.params; // vendor card id
    const { Description, ServiceCharge, category } = req.body;

    if (!ratecardId) {
      return res.status(400).json({
        success: false,
        message: "Ratecard ID is required",
      });
    }

    // ✅ Update existing vendor card only (never create new one here)
    const updatedCard = await Ratecard.findOneAndUpdate(
      { _id: ratecardId, isCloned: true, createdBy: "vendor" }, // filter strict rakho
      { $set: { Description, ServiceCharge, category } },
      { new: true } // return updated document
    )
      .populate("serviceName", "serviceName")
      .populate("category", "categoryName");

    if (!updatedCard) {
      return res.status(404).json({
        success: false,
        message: "Ratecard not found for update",
      });
    }

    return res.json({
      success: true,
      message: "Ratecard updated successfully",
      data: updatedCard,
    });
  } catch (error) {
    console.error("Error in updateVendorRateCard:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};



// DELETE Vendor RateCard
const deleteVendorRateCard = async (req, res) => {
  try {
    const vendorId = req.user?._id;
    const { ratecardId } = req.params;

    const deleted = await Ratecard.findOneAndDelete({
      _id: ratecardId,
      shopId: vendorId,
      isDefault: false
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: "Ratecard not found or not allowed to delete" });
    }

    return res.json({ success: true, message: "Ratecard deleted" });

  } catch (error) {
    return res.status(500).json({ success: false, message: "Internal error", error: error.message });
  }
};


const updateMultipleRatecards = async (req, res) => {
  try {
    const { ratecardIds, Description, ServiceCharge } = req.body;

    if (!ratecardIds || !Array.isArray(ratecardIds)) {
      return res.status(400).json({ 
        success: false, 
        message: "ratecardIds must be an array" 
      });
    }

    const updateFields = {};
    if (Description !== undefined) updateFields.Description = Description;
    if (ServiceCharge !== undefined) updateFields.ServiceCharge = ServiceCharge;

    console.log("Updating Ratecards:", ratecardIds);
    console.log("Update Fields:", updateFields);

    const result = await Ratecard.updateMany(
      { _id: { $in: ratecardIds } },
      { $set: updateFields }
    );

    res.json({
      success: true,
      message: `${result.modifiedCount} ratecards updated successfully`,
    });
  } catch (err) {
    console.error("Bulk update error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};



module.exports = { addRateCard,updateMultipleRatecards, updateVendorRateCard, deleteVendorRateCard,getRatecard, getAllRatecards ,getRatecardforAdmin, findratecard, updateRateCard, deleteRatecard , addVendorRateCard, getVendorOwnRateCard  }