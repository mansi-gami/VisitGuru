const { Schema, model } = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const userSchema = new Schema(
    {
        fullName:
        {
            type: String,
            default: null
        },
        mobile:
        {
            type: String,
             maxlength: 10,
        },
        address:
        {
            type: String,
            default: null
        },
        city:
        {
            type: String,
            default: null
        },
        pincode:
        {
            type: String,
            default: null
        },
    }, {
    timestamps: true
}
);

// Generate JWT Token
userSchema.methods.generateAccessToken = async function () {
    return jwt.sign(
        { _id: this._id },
        "sparkstoideas@6532",
        { expiresIn: "365d" }
    );
};

// Hash password before saving
userSchema.pre("save", async function (next) {
    try {
        if (!this.isModified("password")) return next();
        this.password = await bcrypt.hash(this.password, 10);
        next();
    } catch (error) {
        next(error);
    }
});

//Compare password
userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password);
};

const User = model("User", userSchema);
module.exports = { User }