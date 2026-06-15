const mongoose = require("mongoose");
const { Schema, model } = mongoose;
const { v4: uuidv4 } = require("uuid");
const InvoiceSchema = new Schema(
  {
    userID: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    shopID: {
      type: Schema.Types.ObjectId,
      ref: "Freelancer",
    },
    employeeID: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
    },
    bookID: {
      type: Schema.Types.ObjectId,
      ref: "Bookservice",
    },

    isBooking: {
      type: Boolean,
      default: false, // invoice create થયા પહેલાં hamesha false
    },

    serviceID: [
      {
        service: { type: Schema.Types.ObjectId, ref: "Service" },
        quantity: { type: Number, default: 1 },
      },
    ],

    // 🔹 Ratecards with quantity
    ratecardIds: [
      {
        ratecard: { type: Schema.Types.ObjectId, ref: "Ratecard" },
        quantity: { type: Number, default: 1 },
      },
    ],

    amount: Number,

    additionalCharge: {
      type: String,
      default: "0",
    },
    discount: {
      type: String,
      default: "0",
    },

    bookingNumber: {
      type: Number,
      default: null,
      index: true,
    },
    invoiceNumber: {
      type: Number,
      default: 1,
    },

    status: {
      type: String,
      enum: ["Approved", "Completed", "Pending"],
      default: "Pending",
    },

    // 🔹 Freeze snapshot
    completedSnapshot: {
      services: [
        {
          uuid: { type: String, default: uuidv4 },
          serviceId: { type: Schema.Types.ObjectId },
          serviceName: String,
          description: String,
          price: Number,
          quantity: Number,
          subtotal: Number,
          category: {
            _id: { type: Schema.Types.ObjectId },
            name: String,
          },
          type: { type: String, enum: ["Service", "Ratecard", "Deleted"] },
          isLocked: { type: Boolean, default: true },
        },
      ],
      amount: Number,
      frozenAt: Date,
      isFinal: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

const Invoice = model("Invoice", InvoiceSchema);
module.exports = { Invoice };
