const mongoose = require("mongoose");
const { Schema, model } = mongoose;

const DirectInvoiceSchema = new Schema(
  {
    shopID: {
      type: Schema.Types.ObjectId,
      ref: "Freelancer",
      required: true,
    },
    userName: {
      type: String,
      required: true,
    },
    userPhone: {
      type: String,
      required: true,
    },
    serviceID: [
      {
        service: { type: Schema.Types.ObjectId, ref: "Service" },
        quantity: { type: Number, default: 1 },
        ratecard: { type: Schema.Types.ObjectId, ref: "Ratecard", default: null },
      },
    ],
    amount: { type: Number, default: 0 },
    additionalCharge: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["Pending", "Completed"],
      default: "Pending",
    },
    completedSnapshot: {
      services: [
        {
          uuid: { type: String },
          serviceId: { type: Schema.Types.ObjectId },
          serviceName: { type: String },
          description: { type: String },
          price: { type: Number },
          quantity: { type: Number },
          subtotal: { type: Number },
          category: {
            _id: { type: Schema.Types.ObjectId },
            name: { type: String },
          },
          type: { type: String },
          isLocked: { type: Boolean, default: false },
        },
      ],
      amount: { type: Number },
      frozenAt: { type: Date },
      isFinal: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

const DirectInvoice = model("DirectInvoice", DirectInvoiceSchema);
module.exports = { DirectInvoice };
