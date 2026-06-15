const { Schema, model } = require("mongoose");
const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");
const vendorassignSchema = new Schema(
  {
    empId: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
    },
    shopId: {
      type: Schema.Types.ObjectId,
      ref: "Freelancer",
    },
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "Bookservice",
      required: true,
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: "Service", // ✅ Add this line
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User", // ✅ Add this line to fix the error
    },
    isRescheduled: {
      type: Boolean,
      default: false,
    },
    date: {
      type: Date,
    },
    time: {
      type: String,
    },
    isDefault: { type: Boolean, default: false },
    seen: { type: Boolean, default: false },
    completedSnapshot: {
          services: [
            {
              uuid: { type: String, default: uuidv4, required: true },
              serviceId: { type: Schema.Types.ObjectId, refPath: "serviceRef" },
              serviceName: { type: String },
              quantity: { type: Number },
              price: { type: Number },
              subtotal: { type: Number },
              category: {
                _id: { type: Schema.Types.ObjectId },
                name: { type: String },
              },
              type: { type: String },
              isLocked: { type: Boolean, default: true }, // frozen
            },
          ],
        },

    bookingNumber: {
      type: Schema.Types.ObjectId,
      ref: "Bookservice",
    },
    fixedDate: { type: Date },
   isRejected: { type: Boolean, default: true },


    deletedServices: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Service",
      },
    ],
    fixDate: {
      type: Date,
      default: Date.now, // task create time par set thayi
      immutable: true, // mongoose 5.6+ thi supported → pachhi change nai thay
    },
   
  },
  { timestamps: true }
);

const Vendorassign = model("Vendorassign", vendorassignSchema);
module.exports = Vendorassign;
