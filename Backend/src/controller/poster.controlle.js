const Poster = require("../model/Poster");

// 📌 Add New Poster
const addPoster = async (req, res) => {
  try {
    const file = req.file;
    const { link } = req.body;

    if (!file) {
      return res.status(400).json({ success: false, message: "Image is required" });
    }

    const imagePath = `/temp/${file.filename}`;

    const newPoster = await Poster.create({ image: imagePath, link });

    return res.status(201).json({
      success: true,
      message: "Poster added successfully",
      data: newPoster
    });

  } catch (error) {
    console.error("Add Poster Error:", error.message);
    return res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// 📌 Update Poster
const updatePoster = async (req, res) => {
  try {
    const { id } = req.params;
    const file = req.file;
    const { link } = req.body;

    const updateFields = { link };
    if (file) {
      updateFields.image = `/temp/${file.filename}`;
    }

    const updated = await Poster.findByIdAndUpdate(id, updateFields, { new: true });

    if (!updated) {
      return res.status(404).json({ success: false, message: "Poster not found" });
    }

    return res.status(200).json({ success: true, message: "Poster updated", data: updated });

  } catch (error) {
    console.error("Update Poster Error:", error.message);
    return res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ✅ Get All Posters
const getPosters = async (req, res) => {
  try {
    // Step 1: Always keep posters ordered by "position"
    let posters = await Poster.find().sort({ position: 1, createdAt: 1 });

    // Step 2: If any poster has no position, assign sequential positions
    for (let i = 0; i < posters.length; i++) {
      if (!posters[i].position || posters[i].position !== i + 1) {
        posters[i].position = i + 1;
        await posters[i].save();
      }
    }

    // Step 3: Fetch again with correct positions
    posters = await Poster.find().sort({ position: 1 });

    return res.status(200).json({
      success: true,
      data: posters
    });

  } catch (error) {
    console.error("Get Posters Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Error fetching posters",
      error: error.message
    });
  }
};


// ✅ Delete Poster
 const deletePoster = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await Poster.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Poster not found" });
    }

    return res.status(200).json({ success: true, message: "Poster deleted successfully", data: deleted });

  } catch (error) {
    console.error("Delete Poster Error:", error.message);
    return res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

const mongoose = require("mongoose");
const reorderPosters = async (req, res) => {
  try {
    const { order } = req.body; // array of poster IDs in new order

    if (!Array.isArray(order) || order.length === 0) {
      return res.status(400).json({ success: false, message: "Invalid order data" });
    }

    // Validate ObjectIds
    const invalidIds = order.filter(id => !mongoose.Types.ObjectId.isValid(id));
    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: "One or more invalid ObjectId values",
        invalidIds
      });
    }

    // Bulk update with new positions (1,2,3...)
    const bulkOps = order.map((id, index) => ({
      updateOne: {
        filter: { _id: id },
        update: { $set: { position: index + 1 } }
      }
    }));

    const result = await Poster.bulkWrite(bulkOps);

    // Fetch reordered list
    const updated = await Poster.find().sort({ position: 1 });

    res.status(200).json({
      success: true,
      message: "Posters reordered successfully",
      modifiedCount: result.modifiedCount || result.nModified || 0,
      data: updated
    });
  } catch (error) {
    console.error("Reorder Error:", error);
    res.status(500).json({ success: false, message: "Reorder failed", error: error.message });
  }
};


module.exports = {
  addPoster,
  updatePoster,
  getPosters,
  deletePoster, 
  reorderPosters
};  