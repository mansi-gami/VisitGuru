const { Schema, model } = require("mongoose");
const mongoose = require("mongoose");

const serviceSchema = new Schema(
  {
    serviceName: {
      type: String,
      required: true,
    },
    price: {
      type: String,
      required: true,
    },
    serviceImage: {
      type: String, // store URL or Cloudinary public_id
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: "Service",
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
    },
    shopId: {
      type: Schema.Types.ObjectId,
      ref: "Freelancer",
    },
    visibleInCategory: {
      type: Boolean,
      default: false,
    },
    addedBy: {
      type: String,
      enum: ["admin", "vendor"],
      default: "admin",
    },
    quantity: {
      type: Number,
      default: 1,
    },
       vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Freelancer"   // instead of "Vendor"
    },

    // Original admin service reference
   createdBy: { type: String, enum: ["admin", "vendor"],  },
isCloned: { type: Boolean, default: false },
defaultClone: { type: Boolean, default: false }, // admin na default clone māte
originalServiceId: { type: mongoose.Schema.Types.ObjectId, ref: "Service" }

  },
  {
    timestamps: true,
  }
);

const Service = model("Service", serviceSchema);
module.exports = { Service };