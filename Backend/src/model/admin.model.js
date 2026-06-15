const { Schema, model } = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const adminSchema = new Schema(
    {
        fullName: {
            type: String,
            default: "",
        },
        email: {
            type: String,
            lowercase: true,
            default: "",
        },
        image: {
            type: String, 
            require: true,
        },
        password: {
            type: String,
            require: true,
        },
        lastLogin: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

adminSchema.methods.genrateAccessToken = async function () {
    return jwt.sign(
        {
            _id: this._id,
        },
        "sparkstoideas@6532",
        {
            expiresIn: "1d",
        }
    );
};

adminSchema.pre("save", async function (next) {
    try {
        if (!this.isModified("password")) return next();
        this.password = await bcrypt.hash(this.password, 10);
        next();
    } catch (error) {
        next(error);
    }
});

adminSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password);
};

const Admin = model("Admin", adminSchema);
module.exports = { Admin };