const { Schema, model } = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const freelancerSchema = new Schema(
    {
        firstName:
        {
            type: String,
            default: null
        },
        lastName:
        {
            type: String,
            default: null
        },
        DOB:
        {
            type: Date,
            default: null
        },
        shopName:
        {
            type: String,
            default: null
        },
         status: {
    type: String,
    enum: ["Active", "Suspended"],
    default: "Active",
  },
        email:
        {
            type: String,
            lowercase: true,
            default: null
        },
        mobile:
        {
            type: String,
            unique: true
        },
        otp:
        {
            type: String,
        },
        Emergencymobile:
        {
            type: String,
            default: null
        },
        address:
        {
            type: String,
            default: null
        },
        city:
            [{
                type: Schema.Types.ObjectId,
                ref: "City",
                default: null
            }],
        area:
        {
            type: String,
            default: null
        },
        pincode:
        {
            type: String,
            default: null
        },
        category:
            [{
                type: Schema.Types.ObjectId,
                ref: "Category",
                default: null
            }],
        categoryVerified:
        {
            type: Boolean,
            default: false,
        },
        isVerified:
        {
            type: Boolean,
            default: false,
        },
        image: {
            type: String,
            require: true,
        },
        clockID:
        {
            type: Schema.Types.ObjectId,
            ref: "Clock",
            default: null
        },
        isVendor:
        {
            type: Boolean,
            default: true,
        },
        fcmToken: {

            type: String,
        },
        isBlocked: {
            type: Boolean,
            default: false,
        },
         isDeleted: { type: Boolean, default: false },
         registerAs: {
      type: String,
      enum: ["Freelancer", "ServiceCenter"]
      
    },
         shopId: { type:Schema.Types.ObjectId, ref: "Shop"},
        
    },
    {
        timestamps: true
    }
);

freelancerSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        { _id: this._id },
        "sparkstoideas@6532",
        { expiresIn: "365d" }
    );
};


freelancerSchema.pre("save", async function (next) {
    try {
        if (!this.isModified("password")) return next();
        this.password = await bcrypt.hash(this.password, 10);
        next();
    } catch (error) {
        next(error);
    }
});

freelancerSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password);
};

const Freelancer = model("Freelancer", freelancerSchema);
module.exports =  {Freelancer} ;
