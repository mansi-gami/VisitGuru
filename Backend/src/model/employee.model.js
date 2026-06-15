const { Schema, model } = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const empSchema = new Schema(
    {
        firstName:
        {
            type: String,
        },
        lastName:
        {
            type: String,
        },
        image:
        {
            type: String,
            default: null
        },
        mobile:
        {
            type: String,
        },
        isDeleted: {
  type: Boolean,
  default: false
}, 
isDeleted: { type: Boolean, default: false },
        fcmToken: { type: String, default: null }, // ✅ Add this field
        address:
        {
            type: String,
        },
        category:
            [{
                type: Schema.Types.ObjectId,
                ref: "Category",
            }],
        shopName:
        {
            type: Schema.Types.ObjectId,
            ref: "Freelancer",
        },
        clockID:
        {
            type: Schema.Types.ObjectId,
            ref: "Clock",
            default: null
        },
        otp:
        {
            type: String,
        },
        isVerified:
        {
            type: Boolean,
            default: false,
        },
          status: {
                type: String,
                enum: ['Pending', 'Completed', 'Cancelled','Suspended'],
                 default: 'Pending',
        },
          otpExpiresAt: { type: Date }, // ✅ Ensure Date type
        employeeId: {
        type:Schema.Types.ObjectId,
        ref: "Employee",
     
    },
    serviceID: [
  {
    service: {
      type: Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
     isDeleted: { type: Boolean, default: false },
status: { type: String, default: "Active" },
    quantity: {
      type: Number,
      default: 1,
    },
  },
],


    },
  

    {
        timestamps: true
    }
);

// Generate JWT Token
empSchema.methods.generateAccessToken = async function () {
    return jwt.sign(
        { _id: this._id },
        "sparkstoideas@6532",
        { expiresIn: "365d" }
    );
};

// Hash password before saving
empSchema.pre("save", async function (next) {
    try {
        if (!this.isModified("password")) return next();
        this.password = await bcrypt.hash(this.password, 10);
        next();
    } catch (error) {
        next(error);
    }
});

//Compare password
empSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password);
};

const Employee = model("Employee", empSchema);
module.exports = { Employee };

