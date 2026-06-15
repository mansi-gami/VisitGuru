const { Freelancer } = require("../model/freelancer.model.js");
const { Employee } = require("../model/employee.model.js");
const { default: mongoose } = require("mongoose");
const { uploadOnCloudinary } = require("../utils/cloudinary.js");
const { Clock } = require("../model/clock.model.js");
const { cloneServicesToNewVendor } = require("./service.controller.js");
// const moment = require("moment");
const moment = require("moment-timezone");
const TIMEZONE = "Asia/Kolkata";
const axios = require("axios");
const { Service } = require("../model/service.model.js");
const { Category } = require("../model/category.model.js");
const { User } = require("../model/user.model.js");
const { Ratecard } = require("../model/ratecard.model.js");
const Booking = require("../model/bookservice.model.js");
const { Invoice } = require("../model/invoice.model.js");

// //Shop Login
// const flogin = async (req, res) => {
//     try {
//         const { mobile } = req.body;

//         if (!mobile) {
//             return res.status(400).json({ success: false, message: "Mobile number is required." });
//         }

//         const generateOTP = () => Math.floor(1000 + Math.random() * 9000).toString();
//         const otp = generateOTP();

//         // ✅ Pela check karo ke aa number Employee ma chhe ke nai
//         let employee = await Employee.findOne({ mobile });

//         if (employee) {
//             // ✅ Employee chhe, ema OTP update kari mokli do
//             employee.otp = otp;
//             await employee.save();

//             console.log(`OTP sent to employee ${mobile}: ${otp}`);

//             return res.json({
//                 success: true,
//                 message: "OTP sent successfully to employee.",
//                 OTP: otp,
//                 userType: "employee"
//             });
//         }

//         // ✅ Employee nathi, to check karo ke freelancer chhe ke nai
//         let freelancer = await Freelancer.findOne({ mobile });

//         if (!freelancer) {
//             // ✅ Freelancer nathi, to create karo
//             freelancer = await Freelancer.create({ mobile, otp });
//         } else {
//             // ✅ Freelancer chhe, to OTP update karo
//             freelancer.otp = otp;
//             await freelancer.save();
//         }

//         console.log(`OTP sent to freelancer ${mobile}: ${otp}`);

//         return res.json({
//             success: true,
//             message: "OTP sent successfully to freelancer.",
//             OTP: otp,
//             userType: "freelancer"
//         });

//     } catch (error) {
//         return res.status(500).json({
//             success: false,
//             message: "Server Error",
//             error: error.message
//         });
//     }
// };

// //Shop Verify using OTP
// const fverify = async (req, res) => {
//     try {
//         const { mobile, otp } = req.body;

//         if (!mobile || !otp) {
//             return res.status(400).json({ success: false, message: "Mobile number and OTP are required." });
//         }

//         const user = await Freelancer.findOne({ mobile });

//         if (!user) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Mobile number not registered."
//             });
//         }

//         const accessToken = await user.generateAccessToken();

//         // Get unverified employees
//         const employees = await Employee.find({ isVerified: false }).limit(10);

//         // Filter those with missing mobile numbers
//         const missingMobileEmployees = employees.filter(emp => !emp.mobile || emp.mobile.trim() === '');

//         if (user.isVerified && user.otp === otp) {
//             user.otp = null;
//             await user.save({ validateBeforeSave: false });
//             return res.json({
//                 success: true,
//                 message: "Mobile number already registered and OTP verified.",
//                 token: accessToken,
//                 verifyData: user.isVerified,
//                 categoryVerify: user.categoryVerified,
//                 isVendor: user.isVendor,
//                 empId: missingMobileEmployees[0]._id,
//                 data: missingMobileEmployees,
//             });
//         }

//         if (user.otp !== otp) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Invalid OTP."
//             });
//         }

//         user.otp = null;
//         await user.save({ validateBeforeSave: false });

//         res.json({
//             success: true,
//             message: "OTP verified successfully.",
//             token: accessToken,
//             isVerfiy: user.isVerified,
//             categoryVerify: user.categoryVerified,
//             isVendor: user.isVendor,
//             empId: missingMobileEmployees[0]._id,
//             data: missingMobileEmployees,
//         });

//     } catch (error) {
//         return res.json({
//             success: false,
//             message: "Error in code",
//             error: error.message
//         });
//     }
// };

// Shop Login
// const flogin = async (req, res) => {
//     try {
//         const { mobile, fcmToken } = req.body;

//         if (!mobile) {
//             return res.status(400).json({ success: false, message: "Mobile number is required." });
//         }

//         const generateOTP = () => Math.floor(1000 + Math.random() * 9000).toString();
//         const otp = generateOTP();

//         // ✅ Check if mobile exists in Employee
//         let employee = await Employee.findOne({ mobile });

//         if (employee) {
//             employee.otp = otp;
//             if (fcmToken) employee.fcmToken = fcmToken;
//             await employee.save();

//             console.log(`OTP sent to employee ${mobile}: ${otp}`);

//             return res.json({
//                 success: true,
//                 message: "OTP sent successfully to employee.",
//                 OTP: otp,
//                 userType: "employee"
//             });
//         }

//         // ✅ If not employee, check for freelancer
//         let freelancer = await Freelancer.findOne({ mobile });

//         if (freelancer && freelancer.isBlocked) {
//             return res.status(403).json({
//                 success: false,
//                 message: "Access denied. Your account is blocked."
//             });
//         }

//         if (!freelancer) {
//             freelancer = await Freelancer.create({ mobile, otp, fcmToken });
//         } else {
//             freelancer.otp = otp;
//             if (fcmToken) freelancer.fcmToken = fcmToken;
//             await freelancer.save();
//         }

//         console.log(`OTP sent to freelancer ${mobile}: ${otp}`);

//         return res.json({
//             success: true,
//             message: "OTP sent successfully to freelancer.",
//             OTP: otp,
//             userType: "freelancer"
//         });

//     } catch (error) {
//         return res.status(500).json({
//             success: false,
//             message: "Server Error",
//             error: error.message
//         });
//     }
// };

// login
// const flogin = async (req, res) => {
//   try {
//     const { mobile, fcmToken } = req.body;

//     if (!mobile) {
//       return res.status(400).json({ success: false, message: "Mobile number is required." });
//     }

//     const generateOTP = () => Math.floor(1000 + Math.random() * 9000).toString();
//     const otp = generateOTP();

//     // Prepare SMS API details
//     const message = `Your one time password(OTP) is ${otp}. Please do not share this with anyone, thank you. ANYPE.`;
//     const apiKey = "b7a25d4434b34f18bed8b50e9aced65e";
//     const sender = "ANYPEY";
//     const smsUrl = `http://sms.pearlsms.com/public/sms/send?sender=${sender}&smstype=TRANS&numbers=${mobile}&apikey=${apiKey}&message=${encodeURIComponent(message)}`;

//     // Send SMS OTP
//     try {
//       const smsResponse = await axios.get(smsUrl);
//       console.log("SMS Sent Response:", smsResponse.data);
//     } catch (smsError) {
//       console.error("SMS Sending Error:", smsError.message);
//       // You can decide whether to stop or continue here
//     }

//     // Try update Employee OTP and fcmToken using findOneAndUpdate
//     let employee = await Employee.findOneAndUpdate(
//       { mobile },
//       { otp, ...(fcmToken ? { fcmToken } : {}) },
//       { new: true }
//     );

//     if (employee) {
//       console.log(`OTP sent to employee ${mobile}: ${otp}`);

//       return res.json({
//         success: true,
//         message: "OTP sent successfully to employee.",
//         OTP: otp,
//         userType: "employee"
//       });
//     }

//     // If employee not found, handle freelancer
//     let freelancer = await Freelancer.findOne({ mobile });

//     if (!freelancer) {
//       freelancer = await Freelancer.create({ mobile, otp, ...(fcmToken ? { fcmToken } : {}) });
//     } else {
//       freelancer.otp = otp;
//       if (fcmToken) freelancer.fcmToken = fcmToken;
//       await freelancer.save();
//     }

//     console.log(`OTP sent to freelancer ${mobile}: ${otp}`);

//     return res.json({
//       success: true,
//       message: "OTP sent successfully to freelancer.",
//       OTP: otp,
//       userType: "freelancer"
//     });

//   } catch (error) {
//     console.error("Server error in flogin:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Server Error",
//       error: error.message
//     });
//   }
// };

const flogin = async (req, res) => {
  try {
    const { mobile } = req.body;

    if (!mobile) {
      return res.status(400).json({
        success: false,
        message: "Mobile number is required.",
      });
    }

    // Generate OTP
    const generateOTP = () =>
      Math.floor(1000 + Math.random() * 9000).toString();
    const otp = generateOTP();

    // Send SMS
    const message = `Your one time password(OTP) is ${otp}. Please do not share this with anyone, thank you.ANYPE`;
    const apiKey = "b7a25d4434b34f18bed8b50e9aced65e";
    const sender = "ANYPEY";
    const smsUrl = `http://sms.pearlsms.com/public/sms/send?sender=${sender}&smstype=TRANS&numbers=${mobile}&apikey=${apiKey}&message=${encodeURIComponent(
      message
    )}`;
    try {
      await axios.get(smsUrl);
    } catch (smsError) {
      console.error("SMS Error:", smsError.message);
    }

    // 🔍 Check if mobile belongs to a Freelancer
    let freelancer = await Freelancer.findOne({ mobile: mobile.toString() });
    if (freelancer) {
      if (freelancer.isDeleted && !freelancer.canReRegister) {
        return res.status(403).json({
          success: false,
          message: "Your account has been deleted. Please contact support.",
        });
      }

      freelancer.otp = otp;
      freelancer.isVerified = false;
      await freelancer.save();

      return res.json({
        success: true,
        message: "OTP sent successfully to freelancer.",
        OTP: otp,
        userType: freelancer.userType || "freelancer",
      });
    }

    // 🔍 Check if mobile belongs to an Employee
    let employee = await Employee.findOne({ mobile: mobile.toString() });

    if (employee) {
      if (employee.isDeleted || employee.status === "Suspended") {
        // ✅ Convert to new vendor instead of login as employee
        const newVendor = new Freelancer({
          mobile: mobile.toString(),
          otp,
          isVerified: false,
          isVendor: true,
          userType: "freelancer",
        });
        await newVendor.save();

        return res.json({
          success: true,
          message: "Employee was suspended. Registered as vendor instead.",
          OTP: otp,
          userType: "freelancer",
        });
      }

      // Normal employee login (if active)
      employee.otp = otp;
      await employee.save();

      return res.json({
        success: true,
        message: "OTP sent successfully to employee.",
        OTP: otp,
        userType: employee.userType || "employee",
      });
    }

    // ✅ New freelancer (first-time login)
    freelancer = new Freelancer({
      mobile: mobile.toString(),
      otp,
      isVerified: false,
      isVendor: true,
      userType: "freelancer",
    });
    await freelancer.save();

    return res.json({
      success: true,
      message: "OTP sent successfully to new user.",
      OTP: otp,
      userType: "freelancer",
    });
  } catch (error) {
    console.error("flogin error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

// Shop Verify using OTP
// const fverify = async (req, res) => {
//     try {
//         const { mobile, otp, fcmToken } = req.body;

//         if (!mobile || !otp) {
//             return res.status(400).json({ success: false, message: "Mobile number and OTP are required." });
//         }

//         const user = await Freelancer.findOne({ mobile });

//         if (!user) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Mobile number not registered."
//             });
//         }

//         if (user.isBlocked) {
//             return res.status(403).json({
//                 success: false,
//                 message: "Access denied. Your account is blocked.",
//             });
//         }

//         // Match employee using shopName (freelancer._id)
//         const employee = await Employee.findOne({ shopName: user._id });

//         const accessToken = await user.generateAccessToken();

//         // Handle already verified users
//         if (user.isVerified && user.otp === otp) {
//             user.otp = null;
//             if (fcmToken && user.fcmToken !== fcmToken) {
//                 user.fcmToken = fcmToken;
//             }
//             await user.save({ validateBeforeSave: false });

//             return res.json({
//                 success: true,
//                 message: "Mobile number already registered and OTP verified.",
//                 token: accessToken,
//                 verifyData: user.isVerified,
//                 categoryVerify: user.categoryVerified,
//                 isVendor: user.isVendor,
//                 empId: employee?._id || null,
//                 data: employee || null,
//             });
//         }

//         // Handle invalid OTP
//         if (user.otp !== otp) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Invalid OTP."
//             });
//         }

//         // Valid OTP and first-time verification
//         user.otp = null;
//         if (fcmToken && user.fcmToken !== fcmToken) {
//             user.fcmToken = fcmToken;
//         }
//         await user.save({ validateBeforeSave: false });

//         return res.json({
//             success: true,
//             message: "OTP verified successfully.",
//             token: accessToken,
//             isVerfiy: user.isVerified,
//             categoryVerify: user.categoryVerified,
//             isVendor: user.isVendor,
//             empId: employee?._id || null,
//             data: employee || null,
//         });

//     } catch (error) {
//         return res.status(500).json({
//             success: false,
//             message: "Error in code",
//             error: error.message
//         });
//     }
// };
const fverify = async (req, res) => {
  try {
    const { mobile, otp, fcmToken } = req.body;

    if (!mobile || !otp) {
      return res.status(400).json({
        success: false,
        message: "Mobile number and OTP are required.",
      });
    }

    let user = await Freelancer.findOne({ mobile });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Mobile number not registered.",
      });
    }

    // 🚨 Case 1: Deleted or Suspended freelancer account
    if (user.isDeleted || user.status === "Suspended") {
      // Skip employee lookup
      return res.status(200).json({
        success: true,
        message: "Your account is deleted or suspended. Please register again.",
        redirectTo: "addFreelancer",
        freelancerId: user._id,
        isDeleted: user.isDeleted,
        status: user.status,
        empId: null,
        employee: null
      });
    }

    // 🚫 Case 2: Blocked account
    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Your account is blocked.",
      });
    }

    // 🔹 Case 3: Find linked employee only if freelancer is active
    let employee = await Employee.findOne({
      shopName: user._id,
      isDeleted: false,
    });

    // If employee is suspended, treat as null
    if (employee?.status === "Suspended") {
      employee = null;
    }

    const accessToken = await user.generateAccessToken();

    // 🔹 Case 4: Already verified & correct OTP
    if (user.isVerified && user.otp === otp) {
      user.otp = null;
      if (fcmToken && user.fcmToken !== fcmToken) {
        user.fcmToken = fcmToken;
      }
      await user.save({ validateBeforeSave: false });

      return res.json({
        success: true,
        message: "Mobile number already verified.",
        token: accessToken,
        freelancer: user,
        empId: employee?._id || null,
        employee: employee || null,
      });
    }

    // ❌ Case 5: Invalid OTP
    if (user.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP.",
      });
    }

    // ✅ Case 6: First-time valid OTP
    user.isVerified = true;
    user.otp = null;
    if (fcmToken) user.fcmToken = fcmToken;
    await user.save({ validateBeforeSave: false });

    return res.json({
      success: true,
      message: "OTP verified successfully.",
      token: accessToken,
      freelancer: user,
      empId: employee?._id || null,
      employee: employee || null,
    });

  } catch (error) {
    console.error("fverify error:", error);
    return res.status(500).json({
      success: false,
      message: "Error in code",
      error: error.message,
    });
  }
};


//Add Shop Data
// const addFreelancer = async (req, res) => {
//     try {
//         const userId = req.user._id;

//         const existingUser = await Freelancer.findById(userId);
//         if (!existingUser) {
//             return res.json({
//                 success: false,
//                 message: "User not found. Please register first.",
//             });
//         }

//         const {
//             firstName,
//             lastName,
//             DOB,
//             shopName,
//             email,
//             Emergencymobile,
//             address,
//             city,
//             area,
//             pincode,
//         } = req.body;

//         if (!firstName || !lastName || !DOB || !shopName || !email || !Emergencymobile || !address || !city || !area || !pincode) {
//             return res.status(400).json({
//                 success: false,
//                 message: "All fields are required."
//             });
//         }

//         // Validate and convert DOB to Date object
//         const isValidDOB = /^\d{2}\/\d{2}\/\d{4}$/.test(DOB);
//         if (!isValidDOB) {
//             return res.status(400).json({
//                 success: false,
//                 message: "DOB must be in DD/MM/YYYY format."
//             });
//         }
//         const dobConverted = new Date(DOB.split("/").reverse().join("-")); // Converts "DD/MM/YYYY" to "YYYY-MM-DD"

//         const cityArray = Array.isArray(city) ? city : city ? city.split(",") : [];

//         // 1. Update Freelancer data
//         const updatedFreelancer = await Freelancer.findByIdAndUpdate(
//             userId,
//             {
//                 firstName,
//                 lastName,
//                 DOB: dobConverted,
//                 shopName,
//                 email,
//                 Emergencymobile,
//                 address,
//                 city: cityArray,
//                 area,
//                 pincode,
//                 isVerified: true
//             },
//             { new: true }
//         );

//         // 2. Check if already exists in Employee table
//         const employeeExists = await Employee.findOne({ email });
//         if (employeeExists) {
//             return res.json({
//                 success: true,
//                 message: "Freelancer already exists in Employee table.",
//             });
//         }

//         // 3. Insert into Employee table
//         const employeeData = {
//             firstName,
//             lastName,
//             address,
//             shopName: userId,
//             category: [],
//             isFreelancer: true
//         };

//         const newEmployee = new Employee(employeeData);
//         await newEmployee.save();

//         res.json({
//             success: true,
//             message: "Freelancer added successfully and inserted into Employee.",
//         });

//     } catch (error) {
//         console.error("Error in addFreelancer:", error);
//         return res.status(500).json({
//             success: false,
//             message: "Error in server.",
//             error: error.message,
//         });
//     }
// };

const addFreelancer = async (req, res) => {
  try {
    const userId = req.user?._id;
    let user = null;

    if (userId) {
      user = await Freelancer.findById(userId);
    }

    if (!user) {
      const mobile = req.body?.mobile;
      if (!mobile) {
        return res.status(400).json({
          success: false,
          message: "Mobile is required to create account.",
        });
      }

      user = await Freelancer.findOne({ mobile });
      if (!user) {
        user = await Freelancer.create({ mobile });
      }
    }

    const {
      firstName,
      lastName,
      DOB,
      shopName,
      email,
      Emergencymobile,
      address,
      city,
      area,
      pincode,
      registerAs,
    } = req.body;

    if (
      !firstName ||
      !lastName ||
      !DOB ||
      !shopName ||
      !email ||
      !Emergencymobile ||
      !address ||
      !city ||
      !area ||
      !pincode ||
      !registerAs
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields including registerAs are required.",
      });
    }

    if (!["Freelancer", "ServiceCenter"].includes(registerAs)) {
      return res.status(400).json({
        success: false,
        message: "Invalid registerAs value.",
      });
    }

    const isValidDOB = /^\d{2}\/\d{2}\/\d{4}$/.test(DOB);
    if (!isValidDOB) {
      return res.status(400).json({
        success: false,
        message: "DOB must be in DD/MM/YYYY format.",
      });
    }

    const dobConverted = new Date(DOB.split("/").reverse().join("-"));
    const cityArray = Array.isArray(city) ? city : city?.split(",") || [];

    // Default 14-day Silver plan
    const planId = "SilverFree";
    const planDays = 14;
    const planStart = new Date();
    const planEnd = new Date(
      planStart.getTime() + planDays * 24 * 60 * 60 * 1000
    );

    const updatedFreelancer = await Freelancer.findByIdAndUpdate(
      user._id,
      {
        firstName,
        lastName,
        DOB: dobConverted,
        shopName,
        email,
        Emergencymobile,
        address,
        city: cityArray,
        area,
        pincode,
        registerAs,
        isVerified: true,
        planId,
        planDays,
        planStart,
        planEnd,
      },
      { new: true }
    );

    // Add to Employee if not already
    const existingEmployee = await Employee.findOne({ email });
    if (!existingEmployee) {
      const employee = new Employee({
        firstName,
        lastName,
        address,
        shopName: user._id,
        category: [],
        isFreelancer: true,
      });

      await employee.save();
    }

    // Clone all admin services to this new vendor
    await cloneServicesToNewVendor(user._id);

    res.json({
      success: true,
      message: "Freelancer registered successfully.",
      data: updatedFreelancer,
    });
  } catch (error) {
    console.error("addFreelancer error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

//block-unblock freelancer
const blockUnblockFreelancer = async (req, res) => {
  try {
    const { freelancerId } = req.params;
    const { block } = req.body; // true = block, false = unblock

    // Validation
    if (typeof block !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "'block' must be a boolean value (true or false).",
      });
    }

    // Find freelancer
    const freelancer = await Freelancer.findById(freelancerId);
    if (!freelancer) {
      return res.status(404).json({
        success: false,
        message: "Freelancer not found.",
      });
    }

    // Update block status
    freelancer.isBlocked = block;
    await freelancer.save();

    return res.status(200).json({
      success: true,
      message: `Freelancer has been ${
        block ? "blocked" : "unblocked"
      } successfully.`,
      freelancer,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
};

//Add Category
const addCategory = async (req, res) => {
  try {
    const userId = req.user._id;

    const existingUser = await Freelancer.findById(userId);
    if (!existingUser) {
      return res.json({
        success: false,
        message: "User not found. Please register first.",
      });
    }

    const { category } = req.body;
    if (!category) {
      return res.status(400).json({
        success: false,
        message: "Category required.",
      });
    }

    // Convert category input to an array if it's not already
    const categoryArray = Array.isArray(category)
      ? category
      : category.split(",");

    // Append new categories to the existing array without duplicates
    const updatedUser = await Freelancer.findByIdAndUpdate(
      userId,
      {
        $addToSet: { category: { $each: categoryArray } },
        categoryVerified: true,
      },
      { new: true }
    );

    res.json({
      success: true,
      message: "Category added successfully.",
      data: updatedUser,
    });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

//Get All Shop
// const getallFrelancer = async (req, res) => {
//     try {
//         const freelancers = await Freelancer.aggregate([
//             {
//                 $lookup: {
//                     from: "categories",
//                     localField: "category",
//                     foreignField: "_id",
//                     as: "categoryData"
//                 }
//             },
//             {
//                 $lookup: {
//                     from: "cities",
//                     localField: "city",
//                     foreignField: "_id",
//                     as: "cityData"
//                 }
//             },
//             {
//                 $project: {
//                     _id: 1,
//                     firstName: 1,
//                     lastName: 1,
//                     DOB: { $dateToString: { format: "%d-%m-%Y", date: "$DOB" } },
//                     shopName: 1,
//                     email: 1,
//                     mobile: 1,
//                     Emergencymobile: 1,
//                     createdAt: 1,
//                     address: 1,
//                     pincode: 1,
//                     city: { $map: { input: "$cityData", as: "c", in: "$$c.cityName" } }, // Convert cityData to an array of names
//                     category: { $map: { input: "$categoryData", as: "cat", in: "$$cat.categoryName" } } // Convert categoryData to an array of names
//                 }
//             }
//         ]);

//         return res.json({
//             success: true,
//             message: "Data Fetched Successfully.",
//             data: freelancers
//         });

//     } catch (error) {
//         console.error("Error in getallFreelancer:", error);
//         return res.json({
//             success: false,
//             message: "Error in code",
//             error: error.message
//         });
//     }
// };

const getallFrelancer = async (req, res) => {
  try {
    const { registerAs } = req.query;

    // Filter condition
    const matchStage = {};
    if (registerAs) {
      matchStage.registerAs = registerAs;
    }

    const freelancers = await Freelancer.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: "categories",
          localField: "category",
          foreignField: "_id",
          as: "categoryData",
        },
      },
      {
        $lookup: {
          from: "cities",
          localField: "city",
          foreignField: "_id",
          as: "cityData",
        },
      },
      {
        $lookup: {
          from: "bookservices",
          localField: "_id",
          foreignField: "shopID",
          as: "tasks",
        },
      },
      {
        $lookup: {
          from: "invoices",
          localField: "_id",
          foreignField: "shopID",
          as: "invoices",
        },
      },
      {
        $lookup: {
          from: "employees",
          localField: "_id",
          foreignField: "shopName",
          as: "employeeData",
        },
      },
      {
        $addFields: {
          totalTask: { $size: "$tasks" },
          completedTask: {
            $size: {
              $filter: {
                input: "$tasks",
                as: "task",
                cond: { $eq: ["$$task.status", "Completed"] },
              },
            },
          },
          totalEarning: {
            $sum: {
              $map: {
                input: {
                  $filter: {
                    input: "$invoices",
                    as: "inv",
                    cond: {
                      $in: [
                        "$$inv.bookID",
                        {
                          $map: {
                            input: {
                              $filter: {
                                input: "$tasks",
                                as: "t",
                                cond: { $eq: ["$$t.status", "Completed"] },
                              },
                            },
                            as: "ct",
                            in: "$$ct._id",
                          },
                        },
                      ],
                    },
                  },
                },
                as: "filteredInvoice",
                in: {
                  $cond: [
                    { $isNumber: "$$filteredInvoice.amount" },
                    "$$filteredInvoice.amount",
                    0,
                  ],
                },
              },
            },
          },
          registeredAs: "$registerAs",
          lastName: {
            $cond: {
              if: "$isVendor",
              then: { $concat: ["$lastName", " (.V)"] },
              else: "$lastName",
            },
          },
          totalEmployee: { $size: "$employeeData" },
          employeeNames: {
            $map: {
              input: "$employeeData",
              as: "emp",
              in: {
                $concat: [
                  { $ifNull: ["$$emp.firstName", ""] },
                  " ",
                  { $ifNull: ["$$emp.lastName", ""] },
                ],
              },
            },
          },
        },
      },
      {
        $setWindowFields: {
          sortBy: { createdAt: 1 },
          output: {
            vendorID: { $documentNumber: {} },
          },
        },
      },
    ]);

    // Plan definitions
    const plans = {
      SilverFree: {
        days: 14,
        adsFree: false,
        staff: 1,
        accountAccess: false,
        ownWebsite: false,
        price: 0,
      },
      Silver: {
        days: 30,
        adsFree: true,
        staff: "Unlimited",
        accountAccess: true,
        ownWebsite: true,
        price: 149,
      },
      Gold: {
        days: 90,
        adsFree: true,
        staff: "Unlimited",
        accountAccess: true,
        ownWebsite: true,
        price: 375,
      },
      Platinum: {
        days: 180,
        adsFree: true,
        staff: "Unlimited",
        accountAccess: true,
        ownWebsite: true,
        price: 600,
        originalPrice: 1499,
        discount: 60,
      },
    };

    // Process each freelancer to attach subscription info
    const freelancersWithSubscription = await Promise.all(
      freelancers.map(async (freelancer) => {
        const subscription = await Subscription.findOne({
          userId: freelancer._id,
          isActive: true,
        });

        let planName = "SilverFree";
        let planDetails = plans[planName];
        let subscriptionStatus = "nonsubscribed";
        let startDate = new Date();
        let expiryDate = moment(startDate)
          .add(planDetails.days, "days")
          .toDate();
        let daysLeft = planDetails.days;

        if (subscription && plans[subscription.planName]) {
          planName = subscription.planName;
          planDetails = plans[planName];
          startDate = subscription.startDate;
          expiryDate = moment(startDate).add(planDetails.days, "days").toDate();
          daysLeft = Math.max(0, moment(expiryDate).diff(moment(), "days"));

          if (["Silver", "Gold", "Platinum"].includes(planName)) {
            subscriptionStatus = "subscribed";
          }
        } else if (
          freelancer.planId &&
          freelancer.planStart &&
          freelancer.planEnd
        ) {
          planName = freelancer.planId;
          planDetails = plans[planName] || plans["SilverFree"];
          startDate = freelancer.planStart;
          expiryDate = freelancer.planEnd;
          daysLeft = Math.max(0, moment(expiryDate).diff(moment(), "days"));
        }

        return {
          ...freelancer,
          subscriptionStatus,
          subscriptionPlan: {
            planName,
            startDate,
            expiryDate,
            daysLeft,
            details: planDetails,
          },
        };
      })
    );

    return res.status(200).json({
      success: true,
      message: "Data fetched successfully.",
      data: freelancersWithSubscription,
    });
  } catch (error) {
    console.error("Error in getallFrelancer:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const deleteVendorByAdmin = async (req, res) => {
  try {
    const { vendorId } = req.params;

    // 1️⃣ Find Vendor
    const vendor = await Freelancer.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: "Vendor not found",
        isDeleted: false,
      });
    }

    // -----------------------------
    // 2️⃣ Delete Employees Permanently
    // -----------------------------
    const employees = await Employee.find({ shopName: vendorId });
    let deletedEmployees = { count: 0, details: [] };

    if (employees.length > 0) {
      const empIds = employees.map((e) => e._id);
      await Employee.deleteMany({ _id: { $in: empIds } });

      deletedEmployees = {
        count: empIds.length,
        details: employees.map((e) => ({
          employeeId: e._id,
          employeeName: e.fullName || e.userName || "",
          status: "Deleted",
        })),
      };
    }

    // -----------------------------
    // 3️⃣ Mark Vendor as Deleted (Soft Delete only)
    // -----------------------------
    vendor.isDeleted = true;
    await vendor.save();

    // -----------------------------
    // 4️⃣ Response
    // -----------------------------
    return res.status(200).json({
      success: true,
      message: "Vendor marked as deleted. Employees permanently deleted.",
      isDeleted: true,
      vendorId: vendorId,
      vendorName: vendor.fullName || vendor.shopName,
      deletedEmployees,
    });
  } catch (error) {
    console.error("Error deleting vendor:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
      isDeleted: false,
    });
  }
};



//Update Shop
const updateShop = async (req, res) => {
  try {
    const { shopName, firstName, lastName } = req.body;
    let { city } = req.body;
    const freelancerId = req.user._id;

    let updateQuery = { shopName, firstName, lastName };

    if (city) {
      if (typeof city === "string") {
        city = city
          .split(",")
          .map((id) => new mongoose.Types.ObjectId(id.trim()));
      } else if (Array.isArray(city)) {
        city = city.map((id) => new mongoose.Types.ObjectId(id));
      }
      updateQuery.city = city;
    }

    const updatedShop = await Freelancer.findOneAndUpdate(
      { _id: freelancerId },
      { $set: updateQuery },
      { new: true, runValidators: true }
    );

    if (!updatedShop) {
      return res.status(400).json({
        success: false,
        message: "Shop not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Shop details updated successfully.",
      data: updatedShop,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error in code.",
      error: error.message,
    });
  }
};

//Update Shop Image
const shopImg = async (req, res) => {
  try {
    const _id = req.user._id;

    console.log(req.user);

    console.log(_id);

    const avatarLocalPath = req.file?.path;

    const profile = await uploadOnCloudinary(avatarLocalPath);

    if (!profile.url) {
      return res.json({
        success: false,
        message: "Error while uploading on profile",
      });
    }

    await Freelancer.findByIdAndUpdate(_id, {
      $set: {
        image: profile.url,
      },
    });

    res.json({
      success: true,
      message: "Profile Update Successfully.",
    });
  } catch (error) {
    return res.json({
      success: false,
      message: "Error in code.",
      error: error.message,
    });
  }
};

//Get Shop By Id
const Subscription = require("../model/Subscription.js");
const { Bookservice } = require("../model/bookservice.model");
const Vendorassign = require("../model/vendorassign.model.js");

// const plans = {
//    SilverFree: { days: 14, adsFree: true, staff: "Unlimited", accountAccess: true, ownWebsite: true, price: 0 },
//   Free: { days: 365, adsFree: false, staff: 1, accountAccess: false, ownWebsite: false, price: 0 },
//   Silver: { days: 30, adsFree: true, staff: "Unlimited", accountAccess: true, ownWebsite: true, price: 149 },
//   Gold: { days: 90, adsFree: true, staff: "Unlimited", accountAccess: true, ownWebsite: true, price: 375 },
//   Platinum: { days: 180, adsFree: true, staff: "Unlimited", accountAccess: true, ownWebsite: true, price: 600, originalPrice: 1499, discount: 60 }
// };

const calculatePlanInfo = (startDate, planDays) => {
  const today = moment().startOf("day");
  const start = moment(startDate).startOf("day");
  const expiry = moment(start).add(planDays, "days").startOf("day");
  const daysLeft = Math.max(expiry.diff(today, "days"), 0);
  return {
    startDate: start.toDate(),
    expiryDate: expiry.toDate(),
    daysLeft,
  };
};

//get freelancer profile
const freelancerget = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId)
      return res.status(401).json({ success: false, message: "Unauthorized" });

    // fetch freelancer and basic relations
    let freelancer = await Freelancer.findById(userId).populate("city").lean();
    if (!freelancer)
      return res
        .status(404)
        .json({ success: false, message: "Freelancer not found" });

    if (freelancer.status === "Suspended") {
      freelancer.isDeleted = true;
    }

    // If soft-deleted
    if (freelancer.isDeleted) {
      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
        isDeleted: true,
      });
    }

    const today = moment().startOf("day");

    const plans = {
      SilverFree: {
        days: 14,
        adsFree: true,
        staff: "Unlimited",
        accountAccess: true,
        ownWebsite: true,
        price: 0,
      },
      Free: {
        days: 365,
        adsFree: false,
        staff: 1,
        accountAccess: false,
        ownWebsite: false,
        price: 0,
      },
      Silver: {
        days: 30,
        adsFree: true,
        staff: "Unlimited",
        accountAccess: true,
        ownWebsite: true,
        price: 149,
      },
      Gold: {
        days: 90,
        adsFree: true,
        staff: "Unlimited",
        accountAccess: true,
        ownWebsite: true,
        price: 375,
      },
      Platinum: {
        days: 180,
        adsFree: true,
        staff: "Unlimited",
        accountAccess: true,
        ownWebsite: true,
        price: 600,
        originalPrice: 1499,
        discount: 60,
      },
    };

    // 🔹 Assign SilverFree if never assigned
    const hadSilverFree = await Subscription.exists({
      userId,
      planName: "SilverFree",
    });

    if (!hadSilverFree) {
      const silverStart = today.toDate();
      const silverEnd = moment(silverStart)
        .add(plans.SilverFree.days, "days")
        .toDate();

      await Subscription.create({
        userId,
        planName: "SilverFree",
        startDate: silverStart,
        expiryDate: silverEnd,
        isActive: true,
      });

      await Freelancer.findByIdAndUpdate(userId, {
        planId: "SilverFree",
        planStart: silverStart,
        planEnd: silverEnd,
      });

      freelancer.planId = "SilverFree";
      freelancer.planStart = silverStart;
      freelancer.planEnd = silverEnd;
    }

    // 🔹 Fetch and sequence subscriptions
    let allSubs = await Subscription.find({ userId })
      .sort({ startDate: 1 })
      .lean();
    let currentStartDate = null;
    const updatedSubs = [];

    for (let i = 0; i < allSubs.length; i++) {
      const sub = allSubs[i];
      if (
        sub.planName === "SilverFree" &&
        updatedSubs.find((s) => s.planName === "SilverFree")
      ) {
        continue;
      }

      const planDays = plans[sub.planName]?.days || 0;

      if (updatedSubs.length === 0) {
        currentStartDate = moment(sub.startDate).startOf("day");
      } else {
        const prev = updatedSubs[updatedSubs.length - 1];
        currentStartDate = moment(prev.expiryDate).startOf("day");
      }

      const expiryDate = moment(currentStartDate)
        .add(planDays, "days")
        .startOf("day");

      await Subscription.updateOne(
        { _id: sub._id },
        {
          $set: {
            startDate: currentStartDate.toDate(),
            expiryDate: expiryDate.toDate(),
            isActive: false,
          },
        }
      );

      updatedSubs.push({
        ...sub,
        startDate: currentStartDate.toDate(),
        expiryDate: expiryDate.toDate(),
      });
    }

    allSubs = updatedSubs;

    // 🔹 Determine current and queued plans
    let currentPlan = null;
    let queuedPlans = [];

    for (let i = 0; i < allSubs.length; i++) {
      const sub = allSubs[i];
      const start = moment(sub.startDate).startOf("day");
      const end = moment(sub.expiryDate).startOf("day");

      const planDetails = plans[sub.planName] || {};

      const planInfo = {
        name: sub.planName,
        startDate: sub.startDate,
        expiryDate: sub.expiryDate,
        daysLeft: end.diff(today, "days"),
        totalDays: planDetails.days || 0,
        price: planDetails.price || 0,
        adsFree: planDetails.adsFree || false,
        staff: planDetails.staff || "1",
        accountAccess: planDetails.accountAccess || false,
        ownWebsite: planDetails.ownWebsite || false,
        isActive: false,
      };

      if (today.isSameOrAfter(start) && today.isBefore(end)) {
        planInfo.isActive = true;
        currentPlan = planInfo;

        await Subscription.updateMany(
          { userId },
          { $set: { isActive: false } }
        );
        await Subscription.updateOne(
          { _id: sub._id },
          { $set: { isActive: true } }
        );

        await Freelancer.findByIdAndUpdate(userId, {
          planId: sub.planName,
          planStart: sub.startDate,
          planEnd: sub.expiryDate,
        });
      } else if (today.isBefore(start)) {
        queuedPlans.push(planInfo);
      }
    }

    // 🔹 Deactivate SilverFree if another plan is active
    const hasPaidActive = allSubs.find(
      (s) =>
        s.planName !== "SilverFree" &&
        moment(s.startDate).isSameOrBefore(today) &&
        moment(s.expiryDate).isAfter(today)
    );
    if (hasPaidActive) {
      await Subscription.updateMany(
        { userId, planName: "SilverFree" },
        { $set: { isActive: false } }
      );
    }

    // 🔹 If no active plan → assign Free
    if (!currentPlan) {
      const freePlan = plans["Free"];
      const freeStart = today.toDate();
      const freeEnd = moment(freeStart).add(freePlan.days, "days").toDate();

      currentPlan = {
        name: "Free",
        startDate: freeStart,
        expiryDate: freeEnd,
        daysLeft: freePlan.days,
        totalDays: freePlan.days,
        price: freePlan.price,
        adsFree: freePlan.adsFree,
        staff: freePlan.staff,
        accountAccess: freePlan.accountAccess,
        ownWebsite: freePlan.ownWebsite,
        isActive: true,
      };

      await Subscription.create({
        userId,
        planName: "Free",
        startDate: freeStart,
        expiryDate: freeEnd,
        isActive: true,
      });

      await Freelancer.findByIdAndUpdate(userId, {
        planId: "Free",
        planStart: freeStart,
        planEnd: freeEnd,
      });
    }

    // 🔹 Count completed services
    const completedVendorassigns = await Vendorassign.find({
      empId: userId,
      status: "Completed",
    }).lean();
    const bookingIds = completedVendorassigns.map((v) => v.bookingId);
    const completedBookservices = await Bookservice.find({
      _id: { $in: bookingIds },
      status: "Completed",
    }).lean();

    let totalServicesCompleted = 0;
    completedBookservices.forEach((b) => {
      if (Array.isArray(b.serviceID)) {
        b.serviceID.forEach((s) => {
          totalServicesCompleted += Number(s.quantity || 1);
        });
      }
    });

    // ✅ include isBlocked in response
    const freelancerResponse = {
      ...freelancer,
      isDeleted: !!freelancer.isDeleted,
      isBlocked: !!freelancer.isBlocked,
      currentPlan,
      queuedPlans,
      totalServicesCompleted,
    };

    return res.status(200).json({
      success: true,
      data: freelancerResponse,
    });
  } catch (err) {
    console.error("freelancerget error:", err);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: err.message,
    });
  }
};

const getVendorCompletedServiceCount = async (req, res) => {
  try {
    const { shopID } = req.params;

    if (!shopID) {
      return res.status(400).json({
        success: false,
        message: "shopID is required",
      });
    }

    // Count Bookservices where status is "Completed" for the vendor
    const completedCount = await Bookservice.countDocuments({
      shopID: shopID,
      status: "Completed",
    });

    return res.status(200).json({
      success: true,
      message: "Completed service count fetched",
      serviceCount: completedCount,
    });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

// const getVendorCompletedServiceCountvender = async (req, res) => {

const getVendorCompletedServiceCountvender = async (req, res) => {
  try {
    const { shopID } = req.params;

    if (!shopID || !mongoose.Types.ObjectId.isValid(shopID)) {
      return res.status(400).json({
        success: false,
        message: "Valid shopID is required",
      });
    }

    // 🔹 Fetch frozen snapshots first
    const frozenBookings = await Bookservice.find({
      shopID,
      status: "Completed",
      "completedSnapshot.services.0": { $exists: true }, // ✅ correct key
      "completedSnapshot.isFinal": true,
    })
      .select("completedSnapshot updatedAt userID shopID")
      .populate("userID", "fullName mobile")
      .lean();

    let frozenData = [];

    if (frozenBookings.length > 0) {
      frozenData = frozenBookings.map((b) => ({
        date: new Date(b.updatedAt).toISOString().split("T")[0],
        tasks: [
          {
            bookingID: b._id,
            userID: b.userID,
            shopID: b.shopID,
            services: (b.completedSnapshot.services || []).map((s) => ({
              serviceId: s.serviceId || s.service || null,
              serviceName: s.serviceName,
              quantity: s.quantity,
              price: s.price,
              subtotal: s.subtotal,
              category: s.category || null,
              isLocked: true,
              isFinal: true,
            })),
            totalEarning: b.completedSnapshot.amount,
            completedAt: b.updatedAt,
          },
        ],
      }));
    }

    // 🔹 Aggregate non-frozen bookings
    const taskData = await Bookservice.aggregate([
      {
        $match: {
          shopID: new mongoose.Types.ObjectId(shopID),
          status: "Completed",
          $or: [
            { completedSnapshot: { $exists: false } },
            { "completedSnapshot.services": { $eq: [] } },
            { "completedSnapshot.isFinal": false },
          ], // exclude frozen ones
        },
      },
      {
        $addFields: {
          dateOnly: {
            $dateToString: { format: "%Y-%m-%d", date: "$updatedAt" },
          },
        },
      },
      { $unwind: { path: "$serviceID", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "services",
          localField: "serviceID.service",
          foreignField: "_id",
          as: "serviceInfo",
        },
      },
      {
        $lookup: {
          from: "ratecards",
          localField: "serviceID.ratecard",
          foreignField: "_id",
          as: "ratecardInfo",
        },
      },
      {
        $addFields: {
          "serviceID.serviceName": {
            $cond: [
              { $gt: [{ $size: "$serviceInfo" }, 0] },
              { $arrayElemAt: ["$serviceInfo.serviceName", 0] },
              {
                $ifNull: [
                  { $arrayElemAt: ["$ratecardInfo.Description", 0] },
                  "Unnamed",
                ],
              },
            ],
          },
          "serviceID.price": {
            $cond: [
              { $gt: [{ $size: "$serviceInfo" }, 0] },
              { $toDouble: { $arrayElemAt: ["$serviceInfo.price", 0] } },
              {
                $toDouble: {
                  $arrayElemAt: ["$ratecardInfo.ServiceCharge", 0],
                },
              },
            ],
          },
          "serviceID.quantity": { $toDouble: "$serviceID.quantity" },
          "serviceID.subtotal": {
            $multiply: [
              { $toDouble: "$serviceID.quantity" },
              {
                $cond: [
                  { $gt: [{ $size: "$serviceInfo" }, 0] },
                  { $toDouble: { $arrayElemAt: ["$serviceInfo.price", 0] } },
                  {
                    $toDouble: {
                      $arrayElemAt: ["$ratecardInfo.ServiceCharge", 0],
                    },
                  },
                ],
              },
            ],
          },
        },
      },
      {
        $group: {
          _id: {
            bookingID: "$_id",
            dateOnly: "$dateOnly",
          },
          userID: { $first: "$userID" },
          shopID: { $first: "$shopID" },
          updatedAt: { $first: "$updatedAt" },
          services: { $push: "$serviceID" },
          totalEarning: { $sum: "$serviceID.subtotal" },
        },
      },
      {
        $group: {
          _id: "$_id.dateOnly",
          tasks: {
            $push: {
              bookingID: "$_id.bookingID",
              userID: "$userID",
              shopID: "$shopID",
              services: "$services",
              totalEarning: "$totalEarning",
              completedAt: "$updatedAt",
            },
          },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    // 🔹 Merge frozen + aggregated
    const combinedData = [
      ...frozenData,
      ...taskData.map((d) => ({
        date: d._id,
        tasks: d.tasks,
      })),
    ];

    return res.status(200).json({
      success: true,
      message: "Task-wise completed bookings with frozen snapshots included",
      data: combinedData,
    });
  } catch (error) {
    console.error("Error in getVendorCompletedServiceCountvender:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

//Generate Wrb Link
const generateformLink = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(400).json({
        success: false,
        message: "Authorization token is required",
      });
    }

    const formLink = `https://visitweb.visitguru.in/?token=${authHeader}`;

    return res.json({
      success: true,
      formLink,
    });
  } catch (error) {
    console.error("Error generating form link:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

//Delete Category By Shop
const deleteCatbyShop = async (req, res) => {
  try {
    const shopId = req.user._id;
    const category = req.body.category;

    if (!category) {
      return res.status(400).json({
        success: false,
        message: "Category ID is required.",
      });
    }

    const updatedUser = await Freelancer.findByIdAndUpdate(
      shopId,
      { $pull: { category: category } },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(400).json({
        success: false,
        message: "Freelancer not found.",
      });
    }

    if (updatedUser.category.length === 0) {
      await Freelancer.findByIdAndUpdate(
        shopId,
        { categoryVerified: false },
        { new: true }
      );

      return res.json({
        success: true,
        message: "Category removed. You have not selected any category.",
      });
    }

    return res.json({
      success: true,
      message: "Category removed successfully.",
    });
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

//Shop Clock-In
// const freelancerClockin = async (req, res) => {
//     try {

//         const shopId = req.user._id
//         const startOfDay = new Date();
//         startOfDay.setHours(0, 0, 0, 0);

//         const endOfDay = new Date();
//         endOfDay.setHours(23, 59, 59, 999);

//         const existingClockIn = await Clock.findOne({
//             shopId: req.user.id,
//             clockIn: {
//                 $gte: startOfDay,
//                 $lte: endOfDay,
//             },
//         });

//         if (existingClockIn) {
//             return res.json({
//                 success: false,
//                 message: "Vendor has already clocked in for today.",
//             });
//         }

//         const data = await Clock.create({
//             shopId: req.user.id,
//             clockIn: new Date(),
//         });

//         await Freelancer.findByIdAndUpdate(req.user._id, {
//             clockID: data._id,
//         });

//         res.json({
//             success: true,
//             message: "ClockIn Successfully.",
//         });
//     } catch (e) {
//         res.json({
//             success: false,
//             message: e.message,
//         });
//     }
// }

const freelancerClockin = async (req, res) => {
  try {
    const freelancerId = req.user._id;
    const now = moment().tz("Asia/Kolkata");
    const startOfDay = now.clone().startOf("day").toDate();
    const endOfDay = now.clone().endOf("day").toDate();

    // Check if already clocked in
    const existingClockIn = await Clock.findOne({
      empId: freelancerId,
      clockIn: { $gte: startOfDay, $lte: endOfDay },
    });

    if (existingClockIn) {
      return res.json({
        success: false,
        message: "You have already clocked in today.",
      });
    }

    // Create new clock-in
    const newClock = await Clock.create({
      empId: freelancerId, // <-- Important
      clockIn: now.toDate(),
    });

    // Update freelancer's clockID (optional)
    await Freelancer.findByIdAndUpdate(freelancerId, {
      clockID: newClock._id,
    });

    res.json({
      success: true,
      message: "Clocked in successfully.",
      data: {
        clockIn: now.format("hh:mm A"),
        clockOut: "N/A",
      },
    });
  } catch (e) {
    res.status(500).json({
      success: false,
      message: e.message,
    });
  }
};

//Shop Clockout
// const freelancerclockOut = async (req, res) => {
//     try {
//         const user = await Freelancer.findById(req.user._id);

//         await Clock.findByIdAndUpdate(user.clockID, {
//             clockOut: new Date(),
//         });

//         res.json({
//             success: true,
//             message: "ClockOut Successfully.",
//         });
//     } catch (e) {
//         res.json({
//             success: false,
//             message: e.message,
//         });
//     }
// };
const freelancerclockOut = async (req, res) => {
  try {
    const user = await Freelancer.findById(req.user._id);

    if (!user.clockID) {
      return res.status(400).json({
        success: false,
        message: "No active clock-in found for this freelancer.",
      });
    }

    // Clock-out time in IST
    const clockOutTime = moment().tz("Asia/Kolkata").toDate();

    await Clock.findByIdAndUpdate(user.clockID, {
      clockOut: clockOutTime, // Store clock-out time in UTC, but use IST time for calculation
    });

    // Return the clock-out time in IST
    const clockOutFormatted = moment(clockOutTime)
      .tz("Asia/Kolkata")
      .format("hh:mm A");

    res.json({
      success: true,
      message: "ClockOut Successfully.",
      data: {
        clockIn: moment(user.clockID.clockIn)
          .tz("Asia/Kolkata")
          .format("hh:mm A"),
        clockOut: clockOutFormatted, // Return clock-out time in IST
      },
    });
  } catch (e) {
    res.json({
      success: false,
      message: e.message,
    });
  }
};

//shop clockhistory
// const freelancerClockHistory = async (req, res) => {
//     try {
//         const { freelancerId } = req.body;

//         if (!freelancerId) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Freelancer ID is required.",
//             });
//         }

//         if (!mongoose.Types.ObjectId.isValid(freelancerId)) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Invalid Freelancer ID format.",
//             });
//         }

//         const data = await Clock.aggregate([
//             {
//                 $match: {
//                     shopId: new mongoose.Types.ObjectId(freelancerId),
//                 },
//             },
//             {
//                 $project: {
//                     clockIn: 1,
//                     clockOut: 1,
//                 },
//             },
//             {
//                 $sort: {
//                     _id: -1,
//                 },
//             },
//         ]);

//         const formattedData = data.map((item) => {
//             const clockInTime = moment.utc(item.clockIn);
//             const clockOutTime = moment.utc(item.clockOut);

//             const duration = moment.duration(clockOutTime.diff(clockInTime));
//             const hours = String(Math.floor(duration.asHours())).padStart(2, '0');
//             const minutes = String(duration.minutes()).padStart(2, '0');
//             const seconds = String(duration.seconds()).padStart(2, '0');

//             return {
//                 id: item._id,
//                 date: clockInTime.format("YYYY-MM-DD"),
//                 clockIn: clockInTime.format("hh:mm A"),
//                 clockOut: clockOutTime.format("hh:mm A"),
//                 totalHours: `${hours}:${minutes}:${seconds}`,
//             };
//         });

//         res.json({
//             success: true,
//             message: "Freelancer clock history fetched successfully.",
//             data: formattedData,
//         });
//     } catch (error) {
//         return res.status(500).json({
//             success: false,
//             message: "Error fetching freelancer clock history.",
//             error: error.message,
//         });
//     }
// };

const freelancerClockHistory = async (req, res) => {
  try {
    const { freelancerId } = req.body;

    if (!freelancerId || !mongoose.Types.ObjectId.isValid(freelancerId)) {
      return res.status(400).json({
        success: false,
        message: "Valid Freelancer ID is required.",
      });
    }

    // ✅ Match with correct field: empId
    const data = await Clock.aggregate([
      { $match: { empId: new mongoose.Types.ObjectId(freelancerId) } },
      { $project: { clockIn: 1, clockOut: 1 } },
      { $sort: { _id: -1 } },
    ]);

    if (data.length === 0) {
      return res.json({
        success: false,
        message: "No clock history found for this freelancer.",
      });
    }

    const formattedData = data.map((item) => {
      const clockInTime = moment(item.clockIn).tz("Asia/Kolkata");
      const clockOutTime = item.clockOut
        ? moment(item.clockOut).tz("Asia/Kolkata")
        : null;

      const duration = clockOutTime
        ? moment.duration(clockOutTime.diff(clockInTime))
        : moment.duration(0);
      const hours = String(Math.floor(duration.asHours())).padStart(2, "0");
      const minutes = String(duration.minutes()).padStart(2, "0");
      const seconds = String(duration.seconds()).padStart(2, "0");

      return {
        id: item._id,
        date: clockInTime.format("YYYY-MM-DD"),
        clockIn: clockInTime.format("hh:mm A"),
        clockOut: clockOutTime ? clockOutTime.format("hh:mm A") : "N/A",
        totalHours: clockOutTime ? `${hours}:${minutes}:${seconds}` : "N/A",
      };
    });

    res.json({
      success: true,
      message: "Freelancer clock history fetched successfully.",
      data: formattedData,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error fetching freelancer clock history.",
      error: error.message,
    });
  }
};

// vendorClockHistory

const { Leave } = require("../model/leave.model"); // ✅ Add this line

const vendorClockHistory = async (req, res) => {
  try {
    const { freelancerId, date } = req.body;

    if (!freelancerId || !mongoose.Types.ObjectId.isValid(freelancerId)) {
      return res.status(400).json({
        success: false,
        message: "Valid Freelancer ID is required.",
      });
    }

    if (!date || !moment(date, "DD/MM/YYYY", true).isValid()) {
      return res.status(400).json({
        success: false,
        message: "Date is required in DD/MM/YYYY format.",
      });
    }

    // 🕒 Create a time range of last 18 hours from end of the day (11:59 PM)
    const endOfDay = moment.tz(date, "DD/MM/YYYY", "Asia/Kolkata").endOf("day");
    const startRange = endOfDay.clone().subtract(18, "hours");

    const startDate = startRange.toDate();
    const endDate = endOfDay.toDate();

    // ✅ Check if on Leave
    const leave = await Leave.findOne({
      shopId: freelancerId,
      date: { $gte: startDate, $lte: endDate },
    });

    if (leave) {
      return res.json({
        success: true,
        status: "Absent",
        reason: `Leave applied for ${date}`,
        freelancerId,
        dateChecked: date,
      });
    }

    // ✅ Find clock records in the 18-hour window
    const clockRecord = await Clock.findOne({
      empId: freelancerId,
      $or: [
        { clockIn: { $gte: startDate, $lte: endDate } },
        { clockOut: { $gte: startDate, $lte: endDate } },
      ],
    });

    if (!clockRecord) {
      return res.json({
        success: true,
        status: "Absent",
        reason: `No clock-in or clock-out record for the last 18 hours of ${date}`,
        freelancerId,
        dateChecked: date,
      });
    }

    return res.json({
      success: true,
      status: "Present",
      freelancerId,
      dateChecked: date,
      clockIn: clockRecord.clockIn,
      clockOut: clockRecord.clockOut,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error checking freelancer attendance",
      error: error.message,
    });
  }
};

// const freelancernewkHistory = async (req, res) => {
//     try {
//         const { freelancerId } = req.body;

//         if (!freelancerId || !mongoose.Types.ObjectId.isValid(freelancerId)) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Valid Freelancer ID is required.",
//             });
//         }

//         // Fetch clock history from database
//         const data = await Clock.aggregate([
//             { $match: { shopId: new mongoose.Types.ObjectId(freelancerId) } },
//             { $project: { clockIn: 1, clockOut: 1 } },
//             { $sort: { _id: -1 } },
//         ]);

//         if (data.length === 0) {
//             return res.json({
//                 success: false,
//                 message: "No clock history found for this freelancer.",
//             });
//         }

//         // Format the data with IST conversion and total hours calculation
//         const formattedData = data.map((item) => {
//             // Convert to IST
//             const clockInTime = moment(item.clockIn).tz('Asia/Kolkata');
//             const clockOutTime = item.clockOut ? moment(item.clockOut).tz('Asia/Kolkata') : null;

//             // Calculate duration if clockOut exists
//             const duration = clockOutTime ? moment.duration(clockOutTime.diff(clockInTime)) : moment.duration(0);
//             const hours = String(Math.floor(duration.asHours())).padStart(2, '0');
//             const minutes = String(duration.minutes()).padStart(2, '0');
//             const seconds = String(duration.seconds()).padStart(2, '0');

//             return {
//                 id: item._id,
//                 date: clockInTime.format("YYYY-MM-DD"), // Formatted date
//                 clockIn: clockInTime.format("hh:mm A"), // Formatted clock-in time
//                 clockOut: clockOutTime ? clockOutTime.format("hh:mm A") : "N/A", // Formatted clock-out time
//                 totalHours: clockOutTime ? `${hours}:${minutes}:${seconds}` : "N/A", // Total worked hours
//             };
//         });

//         res.json({
//             success: true,
//             message: "Freelancer clock history fetched successfully.",
//             data: formattedData,
//         });
//     } catch (error) {
//         return res.status(500).json({
//             success: false,
//             message: "Error fetching freelancer clock history.",
//             error: error.message,
//         });
//     }
// };

//update clockhistory
// const updateFreelancerClockHistory = async (req, res) => {
//     try {
//         const { clockId, clockIn, clockOut } = req.body;

//         if (!clockId || (!clockIn && !clockOut)) {
//             return res.status(400).json({
//                 success: false,
//                 message: "clockId and at least one of clockIn or clockOut are required.",
//             });
//         }

//         if (!mongoose.Types.ObjectId.isValid(clockId)) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Invalid clockId format.",
//             });
//         }

//         const update = {};
//         if (clockIn) update.clockIn = new Date(clockIn);
//         if (clockOut) update.clockOut = new Date(clockOut);

//         const updatedClock = await Clock.findByIdAndUpdate(clockId, update, { new: true });

//         if (!updatedClock) {
//             return res.status(404).json({
//                 success: false,
//                 message: "Clock record not found.",
//             });
//         }

//         res.json({
//             success: true,
//             message: "Freelancer clock history updated successfully.",
//             data: updatedClock,
//         });

//     } catch (error) {
//         return res.status(500).json({
//             success: false,
//             message: "Error updating freelancer clock history.",
//             error: error.message,
//         });
//     }
// };

const updateFreelancerClockHistory = async (req, res) => {
  try {
    const { clockId, clockIn, clockOut } = req.body;

    if (!clockId || (!clockIn && !clockOut)) {
      return res.status(400).json({
        success: false,
        message:
          "clockId and at least one of clockIn or clockOut are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(clockId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid clockId format.",
      });
    }

    const update = {};
    const todayDate = moment().tz("Asia/Kolkata").format("YYYY-MM-DD");

    if (clockIn) {
      console.log("clockIn raw:", clockIn);
      console.log("Parsing:", `${todayDate} ${clockIn}`);
      const fullClockIn = moment.tz(
        `${todayDate} ${clockIn}`,
        "YYYY-MM-DD hh:mm A",
        "Asia/Kolkata"
      );
      if (!fullClockIn.isValid()) {
        console.log("Invalid parsed clockIn:", fullClockIn);
        return res.status(400).json({
          success: false,
          message: "Invalid clockIn time format.",
        });
      }
      update.clockIn = fullClockIn.toDate();
    }

    if (clockOut) {
      console.log("clockOut raw:", clockOut);
      const fullClockOut = moment.tz(
        `${todayDate} ${clockOut}`,
        "YYYY-MM-DD hh:mm A",
        "Asia/Kolkata"
      );
      if (!fullClockOut.isValid()) {
        console.log("Invalid parsed clockOut:", fullClockOut);
        return res.status(400).json({
          success: false,
          message: "Invalid clockOut time format.",
        });
      }
      update.clockOut = fullClockOut.toDate();
    }

    const updatedClock = await Clock.findByIdAndUpdate(clockId, update, {
      new: true,
    });

    if (!updatedClock) {
      return res.status(404).json({
        success: false,
        message: "Clock record not found.",
      });
    }

    res.json({
      success: true,
      message: "Freelancer clock history updated successfully.",
      data: {
        _id: updatedClock._id,
        shopId: updatedClock.shopId,
        date: moment(updatedClock.clockIn)
          .tz("Asia/Kolkata")
          .format("YYYY-MM-DD"),
        clockIn: moment(updatedClock.clockIn)
          .tz("Asia/Kolkata")
          .format("hh:mm A"),
        clockOut: updatedClock.clockOut
          ? moment(updatedClock.clockOut).tz("Asia/Kolkata").format("hh:mm A")
          : "N/A",
      },
    });
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating freelancer clock history.",
      error: error.message,
    });
  }
};

const getTodayClockHistoryByFreelancer = async (req, res) => {
  try {
    const { freelancerId } = req.body;

    if (!freelancerId || !mongoose.Types.ObjectId.isValid(freelancerId)) {
      return res.status(400).json({
        success: false,
        message: "Valid Freelancer ID is required.",
      });
    }

    // 24 hours range from now in IST converted to Date
    const endTime = moment().tz("Asia/Kolkata").toDate(); // now
    const startTime = moment()
      .tz("Asia/Kolkata")
      .subtract(24, "hours")
      .toDate();

    const data = await Clock.aggregate([
      {
        $match: {
          empId: new mongoose.Types.ObjectId(freelancerId),
          clockIn: { $gte: startTime, $lte: endTime },
        },
      },
      {
        $project: {
          clockIn: 1,
          clockOut: 1,
        },
      },
      {
        $sort: {
          clockIn: -1,
        },
      },
    ]);

    if (!data || data.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No clock history found for this freelancer in last 24 hours.",
      });
    }

    const formattedData = data.map((item) => {
      const clockInIST = moment(item.clockIn).tz("Asia/Kolkata");
      const clockOutIST = item.clockOut
        ? moment(item.clockOut).tz("Asia/Kolkata")
        : null;

      const duration = clockOutIST
        ? moment.duration(clockOutIST.diff(clockInIST))
        : moment.duration(0);

      const hours = String(Math.floor(duration.asHours())).padStart(2, "0");
      const minutes = String(duration.minutes()).padStart(2, "0");
      const seconds = String(duration.seconds()).padStart(2, "0");

      return {
        id: item._id,
        date: clockInIST.format("YYYY-MM-DD"),
        clockIn: clockInIST.format("hh:mm A"),
        clockOut: clockOutIST ? clockOutIST.format("hh:mm A") : "N/A",
        totalHours: clockOutIST ? `${hours}:${minutes}:${seconds}` : "N/A",
      };
    });

    return res.status(200).json({
      success: true,
      message:
        "Freelancer clock history for last 24 hours fetched successfully.",
      data: formattedData,
    });
  } catch (error) {
    console.error(
      "Error in getLast24HourClockHistoryByFreelancer:",
      error.message
    );
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const { DirectInvoice } = require("../model/DirectInvoice.model.js");

const vgetVendorCompletedServiceCountvender = async (req, res) => {
  try {
    const { shopID } = req.params;

    if (!shopID || !mongoose.Types.ObjectId.isValid(shopID)) {
      return res.status(400).json({
        success: false,
        message: "Valid shopID is required",
      });
    }

    // 🔹 Step 1: Fetch only completed invoices of this shop
    const invoices = await DirectInvoice.find({
      shopID,
      status: "Completed", // ✅ Only completed invoices
    })
      .sort({ createdAt: -1 })
      .lean();

    if (!invoices || invoices.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No completed invoices found for this shop",
      });
    }

    const groupedData = {};
    let totalEarning = 0;
    let totalTask = 0;

    for (const invoice of invoices) {
      const dateOnly = invoice.createdAt.toISOString().split("T")[0];

      let serviceTotal = 0;
      let servicesFormatted = [];
      let isFrozen = false;

      if (
        invoice.completedSnapshot &&
        invoice.completedSnapshot.services?.length
      ) {
        // ✅ Use frozen snapshot if exists
        servicesFormatted = invoice.completedSnapshot.services.map((s) => ({
          ...s,
          isLocked: true,
        }));
        serviceTotal = invoice.completedSnapshot.amount || 0;
        isFrozen = true;
      } else {
        // ❌ Build fresh snapshot
        for (const item of invoice.serviceID || []) {
          const serviceId = item?.service;
          let service = await Service.findById(serviceId).lean();
          let ratecard = null;

          if (!service) ratecard = await Ratecard.findById(serviceId).lean();

          let serviceName = "Deleted Service";
          let price = 0;
          let categoryId = null;
          let type = "Deleted";

          if (service) {
            serviceName = service.serviceName;
            price = Number(service.price || 0);
            categoryId = service.category || null;
            type = "Service";
          } else if (ratecard) {
            serviceName =
              ratecard.rateCardName || ratecard.Description || "Ratecard";
            price = Number(ratecard.ServiceCharge || 0);
            categoryId = ratecard.category || null;
            type = "Ratecard";
          }

          const qty = Number(item.quantity || 1);
          const subtotal = price * qty;
          serviceTotal += subtotal;

          servicesFormatted.push({
            serviceId,
            serviceName,
            description: service?.description || ratecard?.Description || "",
            price,
            quantity: qty,
            subtotal,
            category: categoryId ? { _id: categoryId } : null, // ✅ Always include category ID
            type,
            isLocked: true,
          });
        }

        // Calculate final amount
        const additionalCharge = Number(invoice.additionalCharge || 0);
        const discount = Number(invoice.discount || 0);
        const finalAmount = serviceTotal + additionalCharge - discount;

        // 🔒 Save snapshot permanently
        await DirectInvoice.findByIdAndUpdate(invoice._id, {
          completedSnapshot: {
            services: servicesFormatted,
            amount: finalAmount,
            frozenAt: new Date(),
            isFinal: true,
          },
        });

        serviceTotal = finalAmount;
        isFrozen = true;
      }

      totalEarning += serviceTotal;
      totalTask += 1;

      if (!groupedData[dateOnly]) groupedData[dateOnly] = [];

      groupedData[dateOnly].push({
        invoiceId: invoice._id,
        userName: invoice.userName || "",
        userPhone: invoice.userPhone || "",
        services: servicesFormatted,
        serviceTotal,
        additionalCharge: invoice.additionalCharge || 0,
        discount: invoice.discount || 0,
        finalAmount: serviceTotal,
        createdAt: invoice.createdAt,
        isFrozen,
      });
    }

    const responseData = Object.keys(groupedData)
      .sort((a, b) => new Date(b) - new Date(a))
      .map((date) => ({
        date,
        invoices: groupedData[date],
      }));

    return res.status(200).json({
      success: true,
      message: "Date-wise completed vendor invoices fetched successfully",
      totalTask,
      totalEarning,
      data: responseData,
    });
  } catch (error) {
    console.error("vgetVendorCompletedServiceCountvender error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  flogin,
  fverify,
  deleteVendorByAdmin,
  getVendorCompletedServiceCount,
  vgetVendorCompletedServiceCountvender,
  getVendorCompletedServiceCountvender,
  vendorClockHistory,
  addFreelancer,
  getTodayClockHistoryByFreelancer,
  blockUnblockFreelancer,
  freelancerget,
  getallFrelancer,
  updateShop,
  shopImg,
  addCategory,
  deleteCatbyShop,
  generateformLink,
  freelancerClockin,
  freelancerclockOut,
  freelancerClockHistory,
  updateFreelancerClockHistory,
};
