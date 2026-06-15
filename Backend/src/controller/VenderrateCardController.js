const Ratecard = require("../model/VenderRatecard");
const mongoose = require("mongoose");
// ✅ Get all rate cards for a vendor



exports.addVendorRateCard = async (req, res) => {
  try {
    const vendorId = req.user?._id;
    const { Description, ServiceCharge, category } = req.body;

    if (!vendorId || !ServiceCharge || !category) {
      return res.json({
        success: false,
        message: "Required fields missing."
      });
    }

    const newRatecard = await Ratecard.create({
      shopId: vendorId,
      Description,
      ServiceCharge,
      category,
    });

    return res.json({
      success: true,
      message: "Ratecard Added Successfully.",
      data: newRatecard
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};


// Get Vendor's Own RateCard List — Removed serviceName populate
// exports.getVendorOwnRateCard = async (req, res) => {
exports.getVendorOwnRateCard = async (req, res) => {
  try {
    const vendorId = req.user?._id || req.params.vendorId;

    if (!vendorId) {
      return res.status(400).json({
        success: false,
        message: "Vendor ID is required",
      });
    }

    const objectVendorId = new mongoose.Types.ObjectId(vendorId);

    // Fetch both collections in parallel
    const [adminRatecards, vendorRatecards] = await Promise.all([
      AdminRatecard.find({ shopId: objectVendorId })
        .populate("category", "categoryName")
        .populate("serviceName", "serviceName"),
      VendorRatecard.find({ shopId: objectVendorId })
        .populate("category", "categoryName")
        .populate("serviceName", "serviceName")
    ]);

    // ✅ Merge results into a single array
    const mergedRatecards = [...adminRatecards, ...vendorRatecards];

    return res.json({
      success: true,
      message: "Merged ratecards fetched successfully",
      data: mergedRatecards
    });

  } catch (error) {
    console.error("Error fetching merged ratecards:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

// exports.getVendorRateCards = async (req, res) => {
exports.getVendorRateCards = async (req, res) => {
  try {
    const vendorId = req.user?._id || req.params.vendorId;

    if (!vendorId) {
      return res.status(400).json({
        success: false,
        message: "Vendor ID is required",
      });
    }

    const objectVendorId = new mongoose.Types.ObjectId(vendorId);

    const ratecards = await RateCard.aggregate([
      {
        $match: {
          $or: [
            { shopId: objectVendorId }, // vendor specific
            { shopId: { $exists: false } }, // common without shopId
            { shopId: null } // explicitly null
          ]
        }
      },
      {
        $lookup: {
          from: "services",
          localField: "serviceName",
          foreignField: "_id",
          as: "serviceData"
        }
      },
      {
        $unwind: "$serviceData"
      },
      {
        $lookup: {
          from: "categories",
          localField: "category",
          foreignField: "_id",
          as: "categoryData"
        }
      },
      {
        $unwind: "$categoryData"
      },
      {
        $group: {
          _id: "$serviceName",
          latest: { $first: "$$ROOT" }
        }
      },
      {
        $replaceRoot: { newRoot: "$latest" }
      }
    ]);

    return res.json({
      success: true,
      message: "Unique ratecards fetched successfully",
      data: ratecards
    });
  } catch (error) {
    console.error("Error fetching vendor ratecards:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


// Update Vendor's Own Ratecard
exports.updateVendorRateCard = async (req, res) => {
  try {
    const vendorId = req.user?._id;
    const { ratecardId } = req.params;
    const { Description, ServiceCharge, category } = req.body;

    if (!vendorId || !ratecardId) {
      return res.status(400).json({
        success: false,
        message: "Vendor ID and Ratecard ID are required."
      });
    }

    // Find the ratecard and ensure it belongs to the vendor
    const ratecard = await VendorRatecard.findOne({ _id: ratecardId, shopId: vendorId });

    if (!ratecard) {
      return res.status(404).json({
        success: false,
        message: "Ratecard not found or not owned by vendor."
      });
    }

    // Update fields only if they are provided
    if (Description) ratecard.Description = Description;
    if (ServiceCharge) ratecard.ServiceCharge = ServiceCharge;
    if (category) ratecard.category = category;

    await ratecard.save();

    return res.json({
      success: true,
      message: "Ratecard updated successfully.",
      data: ratecard
    });

  } catch (error) {
    console.error("Error updating ratecard:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// Delete Vendor's Own Ratecard
exports.deleteVendorRateCard = async (req, res) => {
  try {
    const vendorId = req.user?._id;
    const { ratecardId } = req.params;

    if (!vendorId || !ratecardId) {
      return res.status(400).json({
        success: false,
        message: "Vendor ID and Ratecard ID are required."
      });
    }

    // Check if the ratecard belongs to the vendor before deleting
    const ratecard = await VendorRatecard.findOneAndDelete({ _id: ratecardId, shopId: vendorId });

    if (!ratecard) {
      return res.status(404).json({
        success: false,
        message: "Ratecard not found or not owned by vendor."
      });
    }

    return res.json({
      success: true,
      message: "Ratecard deleted successfully."
    });

  } catch (error) {
    console.error("Error deleting ratecard:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};
