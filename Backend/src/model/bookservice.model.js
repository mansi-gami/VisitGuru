const mongoose = require("mongoose");
const { Schema, model } = mongoose;
const { v4: uuidv4 } = require("uuid");

const bookServiceSchema = new Schema(
  {
    userID: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    shopID: {
      type: Schema.Types.ObjectId,
      ref: "Freelancer",
    },
    employeeID: { type: mongoose.Schema.Types.ObjectId, ref: "Employee" },

    serviceID: [
      {
        service: { type: Schema.Types.ObjectId, ref: "Service", required: true },
        quantity: { type: Number, default: 1 },
      },
    ],

    rateCardID: {
      type: Schema.Types.ObjectId,
      ref: "Ratecard",
    },
    description: { type: String, required: false },
    status: { type: String, default: "Pending" },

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
      amount: { type: Number, default: 0 },
      frozenAt: { type: Date },
      isFinal: { type: Boolean, default: false },
    },

    date: { type: Date },
    time: { type: Date },
  },
  { timestamps: true }
);

const Bookservice = model("Bookservice", bookServiceSchema);
module.exports = { Bookservice };
