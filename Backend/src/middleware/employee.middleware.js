// const { Empployee } = require("../model/employee.model.js");
// const jwt = require("jsonwebtoken");

// const empverifyJWT = async (req, res, next) => {
//     try {
//         const token = req.cookies?.accessToken || req.header("Authorization");

//         if (!token) {
//             return res.json({
//                 success: false,
//                 message: "Unauthorized request",
//             });
//         }

//         const decodedToken = jwt.verify(token, "sparkstoideas@6532");

//         if (!decodedToken) {
//             return res.json({
//                 success: false,
//                 message: "invalid token",
//             });
//         }

//         const user = await Empployee.findById(decodedToken?._id).select("-password");

//         if (!user) {
//             return res.json({
//                 success: false,
//                 message: "Invalid Access Token",
//             });
//         }

//         if (user.loginStatus == false) {
//             return res.json({
//                 success: false,
//                 message: "Somthing want to wrong.",
//             });
//         }

//         req.user = user;
//         next();
//     } catch (error) {
//         return res.json({
//             success: false,
//             message: error?.message || "Somthing want to wrong",
//         });
//     }
// };

// module.exports = empverifyJWT;


const { Employee } = require("../model/employee.model");
const jwt = require("jsonwebtoken");

const empverifyJWT = async (req, res, next) => {
    try {
        let token = req.cookies?.accessToken || req.header("Authorization");

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized request",
            });
        }

        // Extract token if it contains "Bearer"
        if (token.startsWith("Bearer ")) {
            token = token.split(" ")[1];
        }

        // Verify JWT token
        const decodedToken = jwt.verify(token, "sparkstoideas@6532");

        if (!decodedToken) {
            return res.status(401).json({
                success: false,
                message: "Invalid token",
            });
        }

        // Find employee by ID
        const user = await Employee.findById(decodedToken?._id).select("-password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid Access Token",
            });
        }

        // Check if employee is logged in
        if (user.loginStatus === false) {
            return res.status(403).json({
                success: false,
                message: "Something went wrong.",
            });
        }

        // Attach user to request
        req.user = user;
        next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error?.message || "Something went wrong.",
        });
    }
};

module.exports = empverifyJWT;
