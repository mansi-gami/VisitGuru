const { Freelancer } = require("../model/freelancer.model.js");
const jwt = require("jsonwebtoken");

const verifyJWT = async (req, res, next) => {
    try {
        const token = req.cookies?.accessToken || req.header("Authorization");
        // console.log(token)

        if (!token) {
            return res.json({
                success: false,
                message: "Unauthorized request",
            });
        }

        const decodedToken = jwt.verify(token, "sparkstoideas@6532");
        // console.log(decodedToken)

        if (!decodedToken) {
            return res.json({
                success: false,
                message: "invalid token",
            });
        }

        const user = await Freelancer.findById(decodedToken?._id).select("-password");

        if (!user) {
            return res.json({
                success: false,
                message: "Invalid Access Token",
            });
        }

        if (user.loginStatus == false) {
            return res.json({
                success: false,
                message: "Somthing want to wrong.",
            });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.json({
            success: false,
            message: error?.message || "Somthing want to wrong",
        });
    }
};

module.exports = verifyJWT;
