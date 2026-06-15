const mongoose = require("mongoose");

const posterSchema = new mongoose.Schema({
  image: {
    type: String,
    required: true,
  },
  link: {
    type: String,
    required: false,
  },
   position: {
    type: Number,
    default: 0 // this controls the display order
  },
}, { timestamps: true });

module.exports = mongoose.model("Poster", posterSchema);
