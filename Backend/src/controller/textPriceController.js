const TextPrice = require("../model/TextPrice.js");

// Create a new TextPrice
exports.createTextPrice = async (req, res) => {
  try {
    const { text } = req.body;

    if (typeof text !== "string" || text.trim() === "") {
      return res.status(400).json({ success: false, message: "Invalid text" });
    }

    const tp = await TextPrice.create({ text }); // ✅ Only text

    res.status(201).json({ success: true, data: tp });
  } catch (err) {
    console.error("createTextPrice error:", err);
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};

// Get all TextPrice records
exports.getAllTextPrices = async (req, res) => {
  try {
    const items = await TextPrice.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: items });
  } catch (err) {
    console.error("getAllTextPrices error:", err);
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};

// Get one TextPrice by ID
exports.getTextPriceById = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await TextPrice.findById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    res.status(200).json({ success: true, data: item });
  } catch (err) {
    console.error("getTextPriceById error:", err);
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};

// Update text by ID
exports.updateTextPrice = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (typeof text !== "string" || text.trim() === "") {
      return res.status(400).json({ success: false, message: "Invalid text" });
    }

    const tp = await TextPrice.findByIdAndUpdate(
      id,
      { text },
      { new: true, runValidators: true }
    );

    if (!tp) {
      return res.status(404).json({ success: false, message: "Not found" });
    }

    res.status(200).json({ success: true, data: tp });
  } catch (err) {
    console.error("updateTextPrice error:", err);
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};
