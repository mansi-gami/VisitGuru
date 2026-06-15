const { Clock } = require("../model/clock.model");
const { Employee } = require("../model/employee.model");
const { default: mongoose } = require("mongoose");
// const moment = require("moment");
const moment = require("moment-timezone");
const TIMEZONE = "Asia/Kolkata";
const axios = require("axios");
const Vendorassign = require("../model/vendorassign.model.js");
const { uploadOnCloudinary } = require("../utils/cloudinary.js");
const { Freelancer } = require("../model/freelancer.model.js");
const { sendNotification } = require("../utils/Notification.js"); // adjust path
const otpStore = {};

const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP
};

// Send OTP
// const sendOTP = async (req, res) => {
//     try {
//         const { mobile } = req.body;

//         if (!mobile) {
//             return res.status(400).json({ success: false, message: "Mobile number is required." });
//         }

//         const otp = generateOTP();
//         const otpExpiresAt = Date.now() + 5 * 60 * 1000;

//         const user = await Employee.findOneAndUpdate(
//             { mobile },
//             { otp, otpExpiresAt },
//             { new: true, upsert: true }
//         );

//         console.log(`OTP for ${mobile}:`, otp);

//         res.json({ success: true, message: "OTP sent successfully.", otp });

//     } catch (error) {
//         res.status(500).json({ success: false, message: "Error in sending OTP.", error: error.message });
//     }
// };

const { sendNotificationEmployee } = require("../utils/Notification.js");

const sendOTP = async (req, res) => {
  try {
    let { employeeId, mobile, fcmToken } = req.body;

    if (!mobile) {
      return res
        .status(400)
        .json({ success: false, message: "Mobile number is required." });
    }

    mobile = String(mobile).trim();
    const otp = generateOTP();
    const otpExpiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes

    let employee;

    if (employeeId) {
      // 🔹 Existing employee → update number, OTP, and fcmToken
      employee = await Employee.findByIdAndUpdate(
        employeeId,
        { otp, otpExpiresAt, mobile, fcmToken },
        { new: true }
      );
      if (!employee) {
        return res
          .status(404)
          .json({ success: false, message: "Employee not found." });
      }
    } else {
      // 🔹 New employee → create record
      employee = new Employee({
        mobile,
        otp,
        otpExpiresAt,
        name: "New Employee", // default
        role: "employee", // default
        fcmToken,
      });
      await employee.save();
    }

    // 👇 SMS Integration
    const apiKey = "b7a25d4434b34f18bed8b50e9aced65e";
    const sender = "ANYPEY";
    const message = `Your one time password(OTP) is ${otp}. Please do not share this with anyone, thank you. ANYPE.`;
    const smsUrl = `http://sms.pearlsms.com/public/sms/send?sender=${sender}&smstype=TRANS&numbers=${mobile}&apikey=${apiKey}&message=${encodeURIComponent(
      message
    )}`;

    try {
      const smsRes = await axios.get(smsUrl);
      console.log("SMS Response:", smsRes.data);
    } catch (smsErr) {
      console.error("Failed to send SMS:", smsErr.message);
    }

    // 🔔 Send notification to employee
    if (fcmToken) {
      await sendNotificationEmployee({
        token: fcmToken,
        title: "Your OTP has been sent",
        description: `Use this OTP: ${otp} to proceed`,
        employeeId: employee._id,
      });
    }

    console.log(`OTP for ${mobile}:`, otp);

    res.json({
      success: true,
      message: employeeId
        ? "OTP sent successfully for existing employee."
        : "New employee created and OTP sent successfully.",
      otp, // ⚠️ Dev mode only
      employeeId: employee._id,
    });
  } catch (error) {
    console.error("❌ sendOTP error:", error.message);
    res
      .status(500)
      .json({
        success: false,
        message: "Error in sending OTP.",
        error: error.message,
      });
  }
};

// Add Employee
// const addEmp = async (req, res) => {
//     try {
//         const shopName = req.user._id;
//         const { firstName, lastName, mobile, address, category, otp } = req.body;

//         if (!mobile || !otp) {
//             return res.json({ success: false, message: "Mobile number and OTP are required." });
//         }

//         // Fetch employee by mobile number
//         const employee = await Employee.findOne({ mobile });

//         if (!employee) {
//             return res.json({ success: false, message: "Invalid OTP or mobile number not found." });
//         }

//         // Validate OTP and expiry
//         if (employee.otp !== otp || employee.otpExpiresAt < Date.now()) {
//             return res.json({ success: false, message: "Invalid OTP or OTP expired." });
//         }

//         // Check if employee already exists with all details

//         if (employee.firstName) {
//             return res.json({ success: false, message: "Employee already exists. Use a different mobile number." });
//         }

//         // Convert category to ObjectId array
//         const categoryArray = category
//             ? (Array.isArray(category) ? category : category.split(",")).map(id => new mongoose.Types.ObjectId(id))
//             : [];

//         // Update employee details after OTP verification
//         employee.firstName = firstName;
//         employee.lastName = lastName;
//         employee.shopName = shopName;
//         employee.address = address;
//         employee.category = categoryArray;
//         employee.isVerified = true;
//         employee.otp = null; // Clear OTP after successful registration
//         employee.otpExpiresAt = null;

//         await employee.save();

//         res.json({ success: true, message: "Employee added successfully.", data: employee });

//     } catch (error) {
//         console.error("Error in addEmp:", error);
//         return res.status(500).json({ success: false, message: "Error in server.", error: error.message });
//     }
// };


const addEmp = async (req, res) => {
  try {
    const shopId = req.user._id; // Current vendor/shop
    const { firstName, lastName, mobile, address, category, otp } = req.body;

    if (!mobile || !otp) {
      return res.status(200).json({
        success: false,
        message: "Mobile number and OTP are required.",
      });
    }

    const mobileStr = String(mobile).trim();
    const otpStr = String(otp).trim();

    console.log("===== ADD EMP LOG =====");
    console.log("Mobile from request:", mobileStr);
    console.log("OTP from request:", otpStr);
    console.log("Shop ID:", shopId);
    console.log("=======================");

    // ❌ Prevent vendors from being added as employees
    const isVendor = await Freelancer.findOne({
      mobile: mobileStr,
      isVendor: true,
      isVerified: true,
    });
    if (isVendor) {
      return res.status(200).json({
        success: false,
        message:
          "This mobile number belongs to a verified vendor. Vendors cannot become employees.",
      });
    }

    // ✅ Fetch latest employee record (including suspended)
    const existingEmp = await Employee.findOne({ mobile: mobileStr }).sort({
      otpExpiresAt: -1,
    });

    if (!existingEmp) {
      return res.status(200).json({
        success: false,
        message: "Mobile number not found or OTP not generated.",
      });
    }

    console.log("Existing Employee OTP:", existingEmp.otp);
    console.log("OTP expires at:", existingEmp.otpExpiresAt);
    console.log("Employee current status:", existingEmp.status);

    // 🟢 If employee is already verified
    if (existingEmp.isVerified) {
      if (existingEmp.shopName?.toString() !== shopId.toString()) {
        // ✅ Fix: allow re-adding suspended employees to a new shop
        if (
          existingEmp.status &&
          existingEmp.status.toLowerCase() === "suspended"
        ) {
          existingEmp.shopName = shopId;
          existingEmp.status = "active";
          console.log("Suspended employee reactivated for new shop");
        } else {
          // 🚫 Active employee → block
          return res.status(200).json({
            success: false,
            message: "This employee is already active in another shop.",
          });
        }
      } else {
        return res.status(200).json({
          success: false,
          message: "This employee is already added to your shop.",
        });
      }
    }

    // ✅ Validate OTP
    const isOtpValid = existingEmp.otp === otpStr;
    const isOtpExpired =
      !existingEmp.otpExpiresAt ||
      new Date(existingEmp.otpExpiresAt).getTime() < Date.now();

    if (!isOtpValid || isOtpExpired) {
      return res.status(200).json({
        success: false,
        message: "Invalid or expired OTP.",
      });
    }

    // ✅ Parse category to ObjectId array
    let categoryArray = [];
    if (category) {
      categoryArray = Array.isArray(category)
        ? category.map((id) => new mongoose.Types.ObjectId(id))
        : typeof category === "string"
        ? category.split(",").map((id) => new mongoose.Types.ObjectId(id.trim()))
        : [];
    }

    // ✅ Update employee record
    existingEmp.firstName = firstName || existingEmp.firstName;
    existingEmp.lastName = lastName || existingEmp.lastName;
    existingEmp.address = address || existingEmp.address;
    existingEmp.category = categoryArray;
    existingEmp.shopName = shopId;
    existingEmp.isVerified = true;
    existingEmp.otp = null;
    existingEmp.otpExpiresAt = null;
    existingEmp.status = "active"; // ✅ ensure active when added to new shop
    if (!existingEmp.userType) existingEmp.userType = "employee";

    await existingEmp.save();

    return res.status(200).json({
      success: true,
      message: "Employee added successfully.",
      data: existingEmp,
    });
  } catch (error) {
    console.error("Error in addEmp:", error);
    return res.status(200).json({
      success: false,
      message: "Internal server error.",
      error: error.message,
    });
  }
};


//Get All Employee getEmp
const {Invoice} = require("../model/invoice.model.js");
const {Service} = require("../model/service.model.js");
const Vendor = require("../model/vendorassign.model.js");


//Get All Employee getEmp
const getEmp = async (req, res) => {
  try {
    const employees = await Employee.find({ isDelete: { $ne: true } })
      .populate({
        path: "category",
        select: "categoryName -_id",
      })
      .populate({
        path: "shopName",
        select: "shopName -_id",
      })
      .populate({
        path: "serviceID.service",
        select: "serviceName price -_id",
      });

    const empIds = employees.map((emp) => emp._id);

    // Fetch all assignments for all employees
    let assignments = await Vendorassign.find({ empId: { $in: empIds } })
      .populate({
        path: "bookingId",
        select: "status serviceID",
      })
      .lean();

    // Filter out duplicate bookingIds
    const seenBookingIds = new Set();
    assignments = assignments.filter((a) => {
      const bid = a.bookingId?._id?.toString();
      if (!bid || seenBookingIds.has(bid)) return false;
      seenBookingIds.add(bid);
      return true;
    });

    // Fetch invoices for those bookings
    const bookingIds = assignments
      .map((item) => item.bookingId?._id)
      .filter((id) => mongoose.Types.ObjectId.isValid(id));

    const invoices = await Invoice.find({ bookID: { $in: bookingIds } })
      .select("bookID status")
      .lean();

    const invoiceMap = {};
    for (const inv of invoices) {
      if (inv.status === "Completed") {
        invoiceMap[inv.bookID.toString()] = "Completed";
      }
    }

    // Map to hold stats for each employee
    const empStats = {};

    for (const assign of assignments) {
      const empId = assign.empId.toString();
      const booking = assign.bookingId;
      if (!booking) continue;

      if (!empStats[empId]) {
        empStats[empId] = {
          totalTasks: 0,
          completedTasks: 0,
          totalEarning: 0,
        };
      }

      // Count total task regardless of status
      empStats[empId].totalTasks += 1;

      // Check if this booking is completed
      const isCompleted =
        invoiceMap[booking._id?.toString()] === "Completed" ||
        booking.status === "Completed";

      if (isCompleted) {
        empStats[empId].completedTasks += 1;

        // Calculate earnings for this booking
        for (const svc of booking.serviceID || []) {
          const service = await Service.findById(svc.service).select("price");
          const price = service?.price || 0;
          const quantity = svc.quantity || 1;
          empStats[empId].totalEarning += price * quantity;
        }
      }
    }

    // Format final response
    const formatted = employees.map((emp) => {
      const stats = empStats[emp._id.toString()] || {
        totalTasks: 0,
        completedTasks: 0,
        totalEarning: 0,
      };

      return {
        _id: emp._id,
        firstName: emp.firstName,
        lastName: emp.lastName,
        mobile: emp.mobile,
        address: emp.address,
        image: emp.image,
        category: emp.category.map((cat) => cat.categoryName),
        shopName: emp.shopName?.shopName || null,
        status: emp.status,
        serviceID: emp.serviceID.map((s) => ({
          serviceName: s.service?.serviceName || null,
          price: s.service?.price || null,
          quantity: s.quantity,
        })),
        totalAssignedTasks: stats.totalTasks,
        totalCompletedTasks: stats.completedTasks,
        totalCompletedEarning: stats.totalEarning,
      };
    });

    return res.status(200).json({
      success: true,
      message: "All employees fetched successfully with task data",
      data: formatted,
    });
  } catch (error) {
    console.error("getEmp error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching employees",
      error: error.message,
    });
  }
};


// delete emp
const deleteEmp = async (req, res) => {
  try {
    const empId = req.params.id;

    // 1️⃣ Find employee
    const employee = await Employee.findById(empId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    // 2️⃣ Get FCM token before deletion
    const token = employee.fcmToken;

    // 3️⃣ Send notification before deletion
    if (token) {
      await sendNotification({
        token: token,
        title: "Account Deleted",
        description: "Your account has been permanently deleted by the admin.",
        freelancerId: empId,
      });
    } else {
      console.warn(`No FCM token found for employee ${empId}, notification skipped.`);
    }

    // 4️⃣ Permanently delete employee from database
    await Employee.deleteOne({ _id: empId });

    // 5️⃣ Respond with success (no data or ID returned)
    res.status(200).json({
      success: true,
      message: "Employee permanently deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Employee Error:", error.message);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};




//Get Employee By ShopId
const getEmpbyid = async (req, res) => {
  try {
    const shopName = req.user._id;

    const users = await Employee.find({ shopName: shopName })
      .populate({
        path: "category",
        select: "categoryName -_id",
      })
      .populate({
        path: "shopName",
        select: "shopName -_id",
      });

    if (users.length > 0) {
      const formattedUsers = users.map(user => ({
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        mobile: user.mobile,
        address: user.address,
        category: user.category.map(cat => cat.categoryName),
        shopName: user.shopName.shopName,
        status: user.status || "Active", // ✅ Include status
      }));

      res.status(200).json({
        success: true,
        message: "Employees found successfully.",
        data: formattedUsers,
      });
    } else {
      res.status(400).json({
        success: false,
        message: "No employees found with this shop name.",
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error in code.",
      error: error.message,
    });
  }
};


//update Employee
const updateEmp = async (req, res) => {
    try {
        const shopId = req.user._id;
        const employeeId = req.params.id;
        let { otp, ...updateData } = req.body;

        if (!otp) {
            return res.json({ success: false, message: "OTP is required." });
        }

        // ✅ Find employee by ID and shop
        const employee = await Employee.findOne({ _id: employeeId, shopName: shopId });

        if (!employee) {
            return res.json({ success: false, message: "Employee not found for this shop." });
        }

        // ✅ OTP check
        if (!employee.otp || employee.otp !== otp) {
            return res.json({ success: false, message: "Invalid OTP." });
        }

        // ✅ Expiry check
        if (Date.now() > employee.otpExpiresAt) {
            return res.json({ success: false, message: "OTP has expired." });
        }

        // ✅ Clear OTP
        await Employee.findByIdAndUpdate(employeeId, { $unset: { otp: 1, otpExpiresAt: 1 } });

        // ✅ Handle category if given
        if (updateData.category) {
            if (Array.isArray(updateData.category)) {
                updateData.category = updateData.category.map(id => new mongoose.Types.ObjectId(id));
            } else {
                updateData.category = updateData.category.split(",").map(id => new mongoose.Types.ObjectId(id.trim()));
            }
        }

        // ✅ Update employee details (including new mobile)
        const updatedEmployee = await Employee.findByIdAndUpdate(
            employeeId,
            { $set: updateData },
            { new: true, runValidators: true }
        );

        res.status(200).json({
            success: true,
            message: "Employee updated successfully.",
            data: updatedEmployee,
        });

    } catch (error) {
        console.error("Error in updateEmp:", error);
        return res.status(500).json({
            success: false,
            message: "Error in server.",
            error: error.message
        });
    }
};


//Login Employee
const loginEmp = async (req, res) => {
    try {
        const { mobile } = req.body;

        if (!mobile) {
            return res.status(400).json({ success: false, message: "Mobile number is required." });
        }

        const generateOTP = () => Math.floor(1000 + Math.random() * 9000).toString();

        const otp = generateOTP();

        let user = await Employee.findOne({ mobile });


        if (!user) {
            return res.json({
                success: false,
                message: "Employee is not register in this number"
            })
        } else {
            user.otp = otp;
            await user.save();
        }

        console.log(`OTP sent to ${mobile}: ${otp}`);

        res.json({ success: true, message: "OTP sent successfully.", OTP: otp });
    } catch (error) {
        return res.json({
            success: false,
            message: "Error in code.",
            error: error.message
        })
    }
}

//Verfiy Employee
const jwt = require("jsonwebtoken");

//Verfiy Employee

const verifyEmp = async (req, res) => {
  try {
    const { mobile, otp, fcmToken } = req.body;

    if (!mobile || !otp) {
      return res.status(400).json({ success: false, message: "Mobile number and OTP are required." });
    }

    const user = await Employee.findOne({ mobile });
    if (!user) {
      return res.status(404).json({ success: false, message: "Employee not found" });
    }

    // ✅ Check OTP
    if (user.otp !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    // ✅ Save/Update FCM Token if provided
    if (fcmToken && user.fcmToken !== fcmToken) {
      user.fcmToken = fcmToken;
    }

    // ✅ Mark verified & clear OTP
    user.isVerified = true;
    user.otp = null;
    await user.save();

    // ✅ Generate JWT Token using schema method
    const accessToken = await user.generateAccessToken();

    return res.status(200).json({
      success: true,
      message: "Employee verified successfully",
      data: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        mobile: user.mobile,
        email: user.email,
        token: accessToken,       // ✅ JWT from schema method
        fcmToken: user.fcmToken,  // ✅ saved FCM token
      },
    });
  } catch (err) {
    console.error("Verify Employee Error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Error verifying employee",
      error: err.message
    });
  }
};



//Emp ClockIn
// const empClockin = async (req, res) => {
//     try {
//         const empId = req.user

//         // await Employee.findByIdAndUpdate(req.user._id); 

//         const startOfDay = new Date();
//         startOfDay.setHours(0, 0, 0, 0);

//         const endOfDay = new Date();
//         endOfDay.setHours(23, 59, 59, 999);

//         const existingClockIn = await Clock.findOne({
//             empId: req.user.id,
//             clockIn: {
//                 $gte: startOfDay,
//                 $lte: endOfDay,
//             },
//         });

//         if (existingClockIn) {
//             return res.json({
//                 success: false,
//                 message: "User has already clocked in for today.",
//             });
//         }

//         const data = await Clock.create({
//             empId: req.user.id,
//             clockIn: new Date(),
//         });

//         await Employee.findByIdAndUpdate(req.user._id, {
//             clockID: data._id,
//         });

//         res.json({
//             success: true,
//             message: "ClockIn Successfully.",
//         });

//     } catch (error) {
//         return res.json({
//             success: false,
//             message: "Error in code.",
//             error: error.message
//         })
//     }
// }

const empClockin = async (req, res) => {
  try {
    const empId = req.user._id;

    // Check existing clock-in
    const startOfDayUTC = moment.tz(TIMEZONE).startOf("day").utc().toDate();
    const endOfDayUTC = moment.tz(TIMEZONE).endOf("day").utc().toDate();

    const existingClockIn = await Clock.findOne({
      empId,
      clockIn: { $gte: startOfDayUTC, $lte: endOfDayUTC },
    });

    if (existingClockIn) {
      return res.status(400).json({
        success: false,
        message: "You have already clocked in today.",
      });
    }

    // Clock-in
    const clockInTimeUTC = new Date();
    const clockData = await Clock.create({ empId, clockIn: clockInTimeUTC });
    await Employee.findByIdAndUpdate(empId, { clockID: clockData._id });

    const formattedClockIn = moment(clockData.clockIn)
      .tz(TIMEZONE)
      .format("YYYY-MM-DD hh:mm A");

    // Fetch employee with shop info
    const employee = await Employee.findById(empId).populate("shopName");

    const employeeFullName = `${employee.firstName} ${employee.lastName}`;

    // Notify employee
    if (employee?.fcmToken) {
      await sendNotification({
        token: employee.fcmToken,
        title: "✅ Clock-In Successful",
        description: `You clocked in at ${formattedClockIn}. Have a great day!`,
        recipientType: "employee",
        employeeId: empId,
      });
    }

    // Notify vendor/shop
    const shop = employee?.shopName;
    if (shop?.fcmToken) {
      await sendNotification({
        token: shop.fcmToken,
        title: "Employee Clocked In",
        description: `${employeeFullName} has clocked in at ${formattedClockIn}.`,
        recipientType: "freelancer",
        freelancerId: shop._id,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Clocked in successfully.",
      clockIn: formattedClockIn,
    });

  } catch (error) {
    console.error("❌ Clock-In Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Something went wrong during clock-in.",
      error: error.message,
    });
  }
};


//Emp Clockout
const empClockout = async (req, res) => {
  try {
    const empId = req.user._id;

    const employee = await Employee.findById(empId).populate("shopName");
    if (!employee || !employee.clockID) {
      return res.status(400).json({ success: false, message: "User or clock entry not found." });
    }

    const clockEntry = await Clock.findById(employee.clockID);
    if (!clockEntry) {
      return res.status(400).json({ success: false, message: "Clock entry not found." });
    }

    if (clockEntry.clockOut) {
      return res.status(400).json({ success: false, message: "ClockOut already recorded." });
    }

    const clockOutTime = new Date();
    await Clock.findByIdAndUpdate(employee.clockID, { clockOut: clockOutTime });

    const formattedClockOut = moment(clockOutTime)
      .tz(TIMEZONE)
      .format("YYYY-MM-DD hh:mm A");

    const employeeFullName = `${employee.firstName} ${employee.lastName}`;

    // Notify employee
    if (employee?.fcmToken) {
      await sendNotification({
        token: employee.fcmToken,
        title: "✅ Clock-Out Successful",
        description: `You clocked out at ${formattedClockOut}.`,
        recipientType: "employee",
        employeeId: empId,
      });
    }

    // Notify vendor/shop
    const shop = employee?.shopName; // Correct field
    if (shop?.fcmToken) {
      await sendNotification({
        token: shop.fcmToken,
        title: "Employee Clocked Out",
        description: `${employeeFullName} has clocked out at ${formattedClockOut}.`,
        recipientType: "freelancer",
        freelancerId: shop._id,
      });
    }

    return res.json({
      success: true,
      message: "ClockOut Successfully.",
      clockOut: formattedClockOut,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error in code.",
      error: error.message,
    });
  }
};


//Employee Clock History
const clockHistory = async (req, res) => {
    try {
        const { empId } = req.body;
 
        if (!empId) {
            return res.status(400).json({
                success: false,
                message: "Employee ID (empId) is required.",
            });
        }
 
        if (!mongoose.Types.ObjectId.isValid(empId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Employee ID format.",
            });
        }
 
        const data = await Clock.aggregate([
            {
                $match: {
                    empId: new mongoose.Types.ObjectId(empId),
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
                    _id: -1,
                },
            },
        ]);
 
        const formattedData = data.map((item) => {
            const clockInTime = moment.utc(item.clockIn);
            const clockOutTime = item.clockOut ? moment.utc(item.clockOut) : null;
 
            let totalHours = "--:--:--";
 
            if (clockOutTime) {
                const duration = moment.duration(clockOutTime.diff(clockInTime));
                const hours = String(Math.floor(duration.asHours())).padStart(2, '0');
                const minutes = String(duration.minutes()).padStart(2, '0');
                const seconds = String(duration.seconds()).padStart(2, '0');
                totalHours = `${hours}:${minutes}:${seconds}`;
            }
 
            return {
                id: item._id,
                date: clockInTime.tz("Asia/Kolkata").format("YYYY-MM-DD"),
                clockIn: clockInTime.tz("Asia/Kolkata").format("hh:mm A"),
                clockOut: clockOutTime ? clockOutTime.tz("Asia/Kolkata").format("hh:mm A") : "--",
                totalHours,
            };
        });
 
        res.json({
            success: true,
            message: "Lifetime clock history fetched successfully.",
            data: formattedData,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error in fetching clock history.",
            err: error.message,
        });
    }
};


//new add
//getClockHistory
const getTodayClockHistory  = async (req, res) => {
  try {
    const { empId } = req.body;

    // 1) Validate empId
    if (!empId) {
      return res.status(400).json({
        success: false,
        message: "Employee ID (empId) is required.",
      });
    }
    if (!mongoose.Types.ObjectId.isValid(empId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Employee ID format.",
      });
    }

    // 2) Compute window: now minus 18 hours → now
    const endTime = moment.tz("Asia/Kolkata");
    const startTime = endTime.clone().subtract(18, "hours");

    // 3) Fetch records with clockIn or clockOut in that window
    const records = await Clock.find({
      empId, // Mongoose will cast the string to ObjectId
      $or: [
        { clockIn: { $gte: startTime.toDate(), $lte: endTime.toDate() } },
        { clockOut: { $gte: startTime.toDate(), $lte: endTime.toDate() } },
      ],
    }).sort({ clockIn: -1 });

    // 4) Format each record
    const formatted = records.map((rec) => {
      const inMoment = moment(rec.clockIn).tz("Asia/Kolkata");
      const outMoment = rec.clockOut
        ? moment(rec.clockOut).tz("Asia/Kolkata")
        : null;

      const totalHours = outMoment
        ? moment
            .utc(outMoment.diff(inMoment))
            .format("HH:mm:ss")
        : "-";

      return {
        id: rec._id,
        clockIn: inMoment.format("YYYY-MM-DD hh:mm A"),
        clockOut: outMoment ? outMoment.format("YYYY-MM-DD hh:mm A") : "-",
        totalHours,
      };
    });

    return res.status(200).json({
      success: true,
      message: "Data fetched for the last 18 hours.",
      data: formatted,
    });
  } catch (error) {
    console.error("Error in getRecentClockHistory:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch recent clock history.",
      error: error.message,
    });
  }
};



const setClockHistory = async (req, res) => {
    try {
        const { employeeId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employeeId format.",
            });
        }

        const clocks = await Clock.find({ employeeId }).sort({ date: -1 });

        if (!clocks.length) {
            return res.status(404).json({
                success: false,
                message: "No clock records found for this employee.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Clock history fetched successfully.",
            data: clocks,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Server error while fetching clock history.",
            error: error.message,
        });
    }
};

//Update clock history
const { DateTime } = require("luxon");
const updateClockHistory = async (req, res) => {
  try {
    const { clockId, date, clockIn, clockOut } = req.body;

    if (!clockId || !date || (!clockIn && !clockOut)) {
      return res.status(400).json({
        success: false,
        message: "clockId, date and at least one of clockIn or clockOut are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(clockId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid clockId format.",
      });
    }

    const update = {};

    const parseDateTime = (dateStr, timeStr) => {
      const isoString = new Date(`${dateStr} ${timeStr}`).toISOString();
      const parsed = new Date(isoString);
      return isNaN(parsed) ? null : parsed;
    };

    if (clockIn) {
      const parsedIn = parseDateTime(date, clockIn);
      if (!parsedIn) {
        return res.status(400).json({
          success: false,
          message: "Invalid clockIn time format.",
        });
      }
      update.clockIn = parsedIn;
    }

    if (clockOut) {
      const parsedOut = parseDateTime(date, clockOut);
      if (!parsedOut) {
        return res.status(400).json({
          success: false,
          message: "Invalid clockOut time format.",
        });
      }
      update.clockOut = parsedOut;
    }

    const updatedClock = await Clock.findByIdAndUpdate(clockId, update, { new: true });

    if (!updatedClock) {
      return res.status(404).json({
        success: false,
        message: "Clock record not found.",
      });
    }

    const formattedClockIn = updatedClock.clockIn
      ? DateTime.fromJSDate(updatedClock.clockIn).setZone("Asia/Kolkata").toFormat("hh:mm a")
      : "Not set";

    const formattedClockOut = updatedClock.clockOut
      ? DateTime.fromJSDate(updatedClock.clockOut).setZone("Asia/Kolkata").toFormat("hh:mm a")
      : "Not set";

    res.json({
      success: true,
      message: "Clock history updated successfully.",
      data: {
        _id: updatedClock._id,
        clockIn: formattedClockIn,
        clockOut: formattedClockOut,
        createdAt: DateTime.fromJSDate(updatedClock.createdAt).setZone("Asia/Kolkata").toISO(),
        updatedAt: DateTime.fromJSDate(updatedClock.updatedAt).setZone("Asia/Kolkata").toISO(),
      },
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error while updating clock history.",
      error: error.message,
    });
  }
};

//Get Empoyee By Id for Profile
const getEmpPro = async (req, res) => {
    try {
        const empId = req.user._id;
        const avatarLocalPath = req.file?.path;

        if (!avatarLocalPath) {
            return res.status(400).json({
                success: false,
                message: "No image file uploaded."
            });
        }

        const uploaded = await uploadOnCloudinary(avatarLocalPath);

        if (!uploaded || !uploaded.url) {
            return res.status(500).json({
                success: false,
                message: "Image upload to Cloudinary failed."
            });
        }

        const updatedEmp = await Employee.findByIdAndUpdate(
            empId,
            { image: uploaded.url }, // ✅ This field matches your schema
            { new: true }
        );

        return res.json({
            success: true,
            message: "Profile photo updated successfully.",
            data: updatedEmp
        });

    } catch (error) {
        return res.json({
            success: false,
            message: " Error in code ",
            error: error.message
        })
    }
}


const Task = require("../model/vendorassign.model.js");          // ✅ add this
const {Booking} = require("../model/bookservice.model.js");    // ✅ add this
const Assignment = require("../model/vendorassign.model.js"); // ✅ add this

//update Emp 
const updateEmployee = async (req, res) => {
    try {
        const empId = req.user._id;

        const { firstName, lastName, address } = req.body;

        const updateData = {};

        if (firstName) updateData.firstName = firstName;
        if (lastName) updateData.lastName = lastName;
        if (address) updateData.address = address;

        const updatedEmployee = await Employee.findByIdAndUpdate(empId, updateData, {
            new: true
        });

        if (!updatedEmployee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        return res.json({
            success: true,
            message: "Employee profile updated",
            data: updatedEmployee
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error in code",
            error: error.message
        });
    }
};


//Get Empoyee By Id for Employee
const getEmployee = async (req, res) => {
  try {
    const empId = req.user._id;

    // Fetch employee profile
    const employee = await Employee.findById(empId)
      .populate({
        path: "shopName",
        select: "fullName shopName status", // include vendor status if needed
      })
      .select("-password"); // exclude password

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    return res.json({
      success: true,
      message: "Employee Data.",
      data: {
        _id: employee._id,
        firstName: employee.firstName,
        lastName: employee.lastName,
        mobile: employee.mobile,
        email: employee.email,
        image: employee.image,
        address: employee.address,
        city: employee.city,
        pincode: employee.pincode,
        category: employee.category,
        serviceID: employee.serviceID,
        clockID: employee.clockID,
        otp: employee.otp,
        isVerified: employee.isVerified,
        status: employee.status,       // ✅ reflects Suspended if updated
        isDeleted: employee.isDeleted,
        __v: employee.__v,
        createdAt: employee.createdAt,
        updatedAt: employee.updatedAt,
        shopName: employee.shopName,   // ✅ full shop detail populated
      },
    });
  } catch (error) {
    console.error("Get Employee Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};



const getTodayClockHistoryByFreelancer = async (req, res) => {
    try {
        const { empId } = req.body;

        if (!empId || !mongoose.Types.ObjectId.isValid(empId)) {
            return res.status(400).json({
                success: false,
                message: "Valid empId is required."
            });
        }

        // Get today's start and end in IST
        const startOfTodayIST = moment().tz('Asia/Kolkata').startOf('day');
        const endOfTodayIST = moment(startOfTodayIST).add(1, 'day');

        // Convert to UTC for DB query
        const startUTC = startOfTodayIST.clone().utc().toDate();
        const endUTC = endOfTodayIST.clone().utc().toDate();

        // 🔍 Find clock records for this empId today
        const clockHistory = await Clock.find({
            empId: empId,
            clockIn: { $gte: startUTC, $lt: endUTC }
        }).sort({ clockIn: 1 });

        // 🧾 Format data
        const formattedHistory = clockHistory.map(clock => ({
            _id: clock._id,
            empId: clock.empId,
            date: moment(clock.clockIn).tz('Asia/Kolkata').format("YYYY-MM-DD"),
            clockIn: moment(clock.clockIn).tz('Asia/Kolkata').format("YYYY-MM-DD hh:mm A"),
            clockOut: clock.clockOut
                ? moment(clock.clockOut).tz('Asia/Kolkata').format("YYYY-MM-DD hh:mm A")
                : "N/A"
        }));

        return res.status(200).json({
            success: true,
            message: "Today's clock history fetched successfully.",
            data: formattedHistory
        });

    } catch (error) {
        console.error("Error in getTodayClockHistoryByEmployee:", error);
        return res.status(500).json({
            success: false,
            message: "Error retrieving today's clock history.",
            error: error.message
        });
    }
};

// controllers/employeeTaskController.js

// const getTasksByEmployee = async (req, res) => {
const getTasksByEmployee = async (req, res) => {
  try {
    const { empId } = req.params;

    if (!empId) {
      return res.status(400).json({ success: false, message: "empId is required" });
    }

    const tasks = await Vendorassign.find({ empId })
      .populate("userId")
      .populate("serviceId")
      .populate("bookingId")
      .populate("shopId");

    res.status(200).json({
      success: true,
      data: tasks,
    });
  } catch (error) {
    console.error("Error fetching tasks:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching tasks",
      error: error.message,
    });
  }
};

module.exports = { addEmp, getEmp, getEmpbyid, getTasksByEmployee,deleteEmp,setClockHistory , getTodayClockHistoryByFreelancer, getTodayClockHistory, updateEmp, sendOTP, loginEmp, verifyEmp, empClockin, empClockout, clockHistory, getEmpPro, updateEmployee, getEmployee, updateClockHistory };