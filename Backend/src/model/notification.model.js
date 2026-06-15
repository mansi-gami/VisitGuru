  const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    shopID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Freelancer",
    },
    title: {
      type: String,
      required: true,
    },
    body: {
      type: String, // Main message body
      default: "",
    },
    description: {
      type: String,
      default: "",
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    empId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
    },
    seen: {
      type: Boolean,
      default: false,
    },
    categoryIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
      },
    ],
    type: {
      type: String,
      enum: ["Text", "Video"],   // Allowed types only

    },
    audience: {
      type: String,
      enum: ["all", "subscribed", "nonsubscribed" , "selected"], // Audience options
     
    },
    role: {
      type: String,
      enum: ["user", "employee", "vendor" , "selected"], // Role options
     
    },
    videoUrl: { type: String }

  },
  {
    timestamps: true, // Adds createdAt and updatedAt
  }
);

const Notification = mongoose.model("Notification", notificationSchema);

module.exports = Notification;
