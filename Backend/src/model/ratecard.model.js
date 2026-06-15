const { Schema, model } = require("mongoose");

const mongoose = require("mongoose");

const rateCardSchema = new Schema(
  {
    Description: {
      type: String,
    },
    ServiceCharge: {
      type: String,
    },
    serviceName: {
      type: Schema.Types.ObjectId,
      ref: "Service",
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
    },
    shopId: {
      type: Schema.Types.ObjectId,
      ref: "Freelancer",
    },
    hasClonedRatecards: {
      type: Boolean,
      default: false,
    },
    visibility: { type: Boolean, default: false },
    createdBy: { type: String, enum: ["admin", "vendor"], default: "vendor" },
    isDefault: { type: Boolean, default: false }, // true = admin master
    isCloned: { type: Boolean, default: false }, // true = vendor copy
    clonedFrom: { type: mongoose.Schema.Types.ObjectId, ref: "Ratecard" }, // track source
    flag: { type: String, default: null },
  },
  {
    timestamps: true,
  }
);

const Ratecard = model("Ratecard", rateCardSchema);
module.exports = { Ratecard };
