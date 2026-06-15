const mongoose = require("mongoose");

const textPriceSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
    trim: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
}, { timestamps: true });

module.exports = mongoose.model("TextPrice", textPriceSchema);
