const { default: mongoose } = require("mongoose");
const { Admin } = require("../model/admin.model.js");
const { User } = require("../model/user.model.js");
const { uploadOnCloudinary } = require("../utils/cloudinary.js");
const jwt = require('jsonwebtoken')

//Register Admin
const register = async (req, res) => {
    try {
        const { fullName, email, password } = req.body;
        const avatarLocalPath = req.file?.path;

        if (!fullName || !email || !password) {
            return res.json({
                success: false,
                message: "all field are required.",
            });
        }

        const existingadmin = await Admin.findOne({ email });

        if (existingadmin) {
            return res.json({
                success: false,
                message: "email is already use.",
            });
        }

        const profile = await uploadOnCloudinary(avatarLocalPath);

        if (!profile.url) {
            return res.json({
                success: false,
                message: "Error while uploading on profile",
            })
        }

        await Admin.create({
            fullName,
            email,
            password,
            image: profile.url,
        });

        res.json({
            success: true,
            message: "register successfully.",
        });

    } catch (e) {
        res.json({
            success: false,
            message: e.message,
        });
    }
};

//Admin Login
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.json({ success: false, message: "All fields are required." });
        }

        const admin = await Admin.findOne({ email });

        if (!admin) {
            return res.json({ success: false, message: "Email is incorrect." });
        }

        const isCorrect = await admin.isPasswordCorrect(password);

        if (!isCorrect) {
            return res.json({ success: false, message: "Password is incorrect." });
        }

        const accessToken = await admin.genrateAccessToken();

        admin.lastLogin = new Date();
        await admin.save({ validateBeforeSave: false });

        return res.json({
            success: true,
            message: "Login Successfully.",
            id: admin._id,
            token: accessToken,  // ✅ Correct token returned here
        });

    } catch (e) {
        res.json({ success: false, message: e.message });
    }
};


//Update Admin
const updateAdmin = async (req, res) => {
    try {
        const adminId = req.params.id;
        const updatedData = req.body;
        const avatarLocalPath = req.file?.path;

        // Optional: Upload new profile image if provided
        if (avatarLocalPath) {
            const profile = await uploadOnCloudinary(avatarLocalPath);
            if (!profile.url) {
                return res.json({
                    success: false,
                    message: "Error while uploading profile image.",
                });
            }
            updatedData.image = profile.url; // Add image to update payload
        }

        const updatedAdmin = await Admin.findByIdAndUpdate(adminId, updatedData, {
            new: true,
            runValidators: true,
        });

        if (!updatedAdmin) {
            return res.json({
                success: false,
                message: "Admin not found.",
            });
        }

        return res.json({
            success: true,
            message: "Admin updated successfully.",
            data: updatedAdmin,
        });

    } catch (error) {
        return res.json({
            success: false,
            message: "Error in code.",
            error: error.message,
        });
    }
};

//Get Admin By ID
const adminByID = async (req, res) => {
    try {
        const AdminId = req.body.AdminId;

        if (!AdminId) {
            return res.json({
                success: false,
                message: "id is required"
            });
        }

        const data = await Admin.findById(AdminId);

        if (!data) {
            return res.json({
                success: false,
                message: "Admin not found"
            });
        }

        res.json({
            success: true,
            message: "Admin fetched successfully",
            data
        });
    } catch (error) {
        return res.json({
            success: false,
            message: "Error in code.",
            error: error.message
        });
    }
};

// Update Admin Password
const updatePassword = async (req, res) => {
  try {
    const { adminId, oldPassword, newPassword } = req.body;

    if (!adminId || !oldPassword || !newPassword) {
      return res.json({
        success: false,
        message: "AdminId, oldPassword and newPassword are required.",
      });
    }

    // Find Admin
    const admin = await Admin.findById(adminId);
    if (!admin) {
      return res.json({
        success: false,
        message: "Admin not found.",
      });
    }

    // Check Old Password
    const isCorrect = await admin.isPasswordCorrect(oldPassword);
    if (!isCorrect) {
      return res.json({
        success: false,
        message: "Old password is incorrect.",
      });
    }

    // Update Password
    admin.password = newPassword;
    await admin.save();

    res.json({
      success: true,
      message: "Password updated successfully.",
    });
  } catch (error) {
    res.json({
      success: false,
      message: "Error updating password.",
      error: error.message,
    });
  }
};



module.exports = {
    register,
    login,
    updateAdmin,
    adminByID,
    updatePassword
};