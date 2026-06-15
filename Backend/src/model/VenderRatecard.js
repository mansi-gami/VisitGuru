const mongoose = require("mongoose");
const { Schema, model } = mongoose;

const rateCardSchema = new Schema(
  {
    Description: {
      type: String,
      required: true,
      trim: true
    },
    ServiceCharge: {
      type: String,
      required: true
    },
    serviceName: {
      type: Schema.Types.ObjectId,
      ref: "Service",
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true
    },
    shopId: {
      type: Schema.Types.ObjectId,
      ref: "Freelancer", // or Vendor model
      required: true
    },
    isGlobal: {
      type: Boolean,
      default: false // true for admin/global rate cards
    }
  },
  { timestamps: true }
);

module.exports = model("VenderRatecard", rateCardSchema);
