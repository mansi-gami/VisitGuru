    const { Leave } = require('../model/leave.model.js');
    const { Clock } = require('../model/clock.model.js');
    const mongoose = require('mongoose');
    const moment = require("moment-timezone");
    const TIMEZONE = "Asia/Kolkata";
    const { Employee } = require('../model/employee.model.js');
    const { Freelancer } = require('../model/freelancer.model'); // âœ… Correct


    // Helper: Get start and end of a day
    const getDayRange = (dateStr) => {
        const date = new Date(dateStr);
        const start = new Date(date);
        start.setHours(0, 0, 0, 0);
        const end = new Date(date);
        end.setHours(23, 59, 59, 999);
        return { start, end };
    };

    // Apply for Leave
    const leaveApply = async (req, res) => {
  try {
    const empId = req.user?.id || req.user?._id || req.body._id;
    const { date, attendanceStatus } = req.body;

    if (!empId || !date || !attendanceStatus) {
      return res.status(400).json({
        success: false,
        message: "Employee ID, date, and attendance status are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(empId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID.",
      });
    }

    const validStatuses = ["HalfDayLeave", "FullDayLeave"];
    if (!validStatuses.includes(attendanceStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid attendance status.",
      });
    }

    // Create day range from provided date (00:00:00 to 23:59:59)
    const { start, end } = getDayRange(date);

    const existingLeave = await Leave.findOne({
      empId,
      date: { $gte: start, $lte: end },
    });

    if (existingLeave) {
      if (
        existingLeave.attendanceStatus === "FullDayLeave" ||
        attendanceStatus === "FullDayLeave" ||
        existingLeave.attendanceStatus === attendanceStatus
      ) {
        return res.json({
          success: false,
          message: `Leave already applied as '${existingLeave.attendanceStatus}' for this date.`,
        });
      }

      return res.status(400).json({
        success: false,
        message: `Conflicting leave already applied for this date.`,
      });
    }

    // Prevent full-day leave if clock-in exists
    const clockInExists = await Clock.findOne({
      empId,
      clockIn: { $gte: start, $lte: end },
    });

    if (clockInExists && attendanceStatus === "FullDayLeave") {
      return res.status(400).json({
        success: false,
        message: "Cannot apply for Full Day Leave after clock-in.",
      });
    }

    // Save leave with time stripped (midnight in local time)
    const localMidnightDate = new Date(new Date(date).setHours(0, 0, 0, 0));

    const leave = await Leave.create({
      empId,
      date: localMidnightDate,
      attendanceStatus,
    });

    // Format response to return correct date in 'YYYY-MM-DD' (IST)
    const formattedDate = leave.date.toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });

    return res.status(201).json({
      success: true,
      message: "Leave applied successfully.",
      data: {
        _id: leave._id,
        empId: leave.empId,
        date: formattedDate, // ✅ IST date
        attendanceStatus: leave.attendanceStatus,
        createdAt: leave.createdAt,
        updatedAt: leave.updatedAt,
      },
    });
  } catch (error) {
    console.error("Leave Apply Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
};


    // Get All Leave with optional filters
   const getLeave = async (req, res) => {
    try {
        const { empId, fromDate, toDate } = req.query;
        const filter = {};

        if (empId && mongoose.Types.ObjectId.isValid(empId)) {
            filter.empId = empId;
        }

        if (fromDate && toDate) {
            const from = new Date(fromDate);
            from.setHours(0, 0, 0, 0);
            const to = new Date(toDate);
            to.setHours(23, 59, 59, 999);
            filter.date = { $gte: from, $lte: to };
        }

        // Fetch leaves with filter
        const data = await Leave.find(filter)
            .sort({ date: -1 })
            .populate('empId', 'name');

        // Count total leaves
        const totalLeaveCount = await Leave.countDocuments(filter);

        // Format response data
        const formattedData = data.map((item) => ({
            _id: item._id,
            empId: item.empId,
            attendanceStatus: item.attendanceStatus,
            date: item.date.toLocaleDateString('en-GB'),
            createdAt: item.createdAt,
            updatedAt: item.updatedAt
        }));

        return res.json({
            success: true,
            message: "Leave data fetched successfully.",
            totalLeaveCount, // ðŸ‘ˆ This is the count you asked for
            data: formattedData
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error fetching leave data.",
            error: error.message
        });
    }
};



    // Marks Present or Absent
    const makePresent = async (req, res) => {
        try {
            const { empId } = req.body;

            if (!empId || !mongoose.Types.ObjectId.isValid(empId)) {
                return res.status(400).json({
                    success: false,
                    message: "Valid employee ID is required.",
                });
            }

            const now = new Date();
            const start = new Date(now);
            start.setHours(0, 0, 0, 0);
            const end = new Date(now);
            end.setHours(23, 59, 59, 999);

            // Check leave
            const leave = await Leave.findOne({
                empId,
                date: { $gte: start, $lte: end }
            });

            if (leave) {
                return res.json({
                    success: true,
                    status: 'Absent',
                    reason: `Leave applied for ${start.toLocaleDateString('en-GB')}`
                });
            }

            // Check clock-in
            const attendance = await Clock.findOne({
                empId: empId,
                clockIn: { $gte: start, $lte: end }
            });

            if (attendance) {
                return res.json({
                    success: true,
                    status: 'Present',
                    reason: `Clock-in found for ${start.toLocaleDateString('en-GB')}`
                });
            }

            return res.json({
                success: true,
                status: 'Absent',
                reason: `No clock-in record for ${start.toLocaleDateString('en-GB')}`
            });

        } catch (error) {
            return res.status(500).json({
                success: false,
                message: "Error checking attendance status",
                error: error.message
            });
        }
    };


    // get present absent for particular shop
    // const getShopEmployeeAttendanceStatus = async (req, res) => {
    //     try {
    //         const { shopId } = req.body;

    //         if (!shopId || !mongoose.Types.ObjectId.isValid(shopId)) {
    //             return res.status(400).json({
    //                 success: false,
    //                 message: "Valid shop ID is required.",
    //             });
    //         }

    //         // Date range: start and end of today
    //         const now = new Date();
    //         const start = new Date(now.setHours(0, 0, 0, 0));
    //         const end = new Date(now.setHours(23, 59, 59, 999));

    //         // Step 1: Get all employees of the shop
    //         const employees = await Employee.find({ shopName: shopId }).lean();

    //         if (!employees.length) {
    //             return res.json({
    //                 success: true,
    //                 message: "No employees found for this shop.",
    //                 data: [],
    //             });
    //         }

    //         // Step 2: For each employee, check leave or clock-in status
    //         const attendanceData = await Promise.all(
    //             employees.map(async (emp) => {
    //                 const empId = emp._id;

    //                 // Check for leave today
    //                 const leave = await Leave.findOne({
    //                     empId,
    //                     date: { $gte: start, $lte: end }
    //                 });

    //                 if (leave) {
    //                     return {
    //                         empId,
    //                         fullName: `${emp.firstName} ${emp.lastName}`,
    //                         status: "Absent",
    //                         reason: `Leave applied for ${start.toLocaleDateString('en-GB')}`
    //                     };
    //                 }

    //                 // Check for clock-in today
    //                 const clock = await Clock.findOne({
    //                     empId,
    //                     clockIn: { $gte: start, $lte: end }
    //                 });

    //                 if (clock) {
    //                     return {
    //                         empId,
    //                         fullName: `${emp.firstName} ${emp.lastName}`,
    //                         status: "Present",
    //                         reason: `Clock-in at ${new Date(clock.clockIn).toLocaleTimeString('en-GB')}`
    //                     };
    //                 }

    //                 // Default to Absent
    //                 return {
    //                     empId,
    //                     fullName: `${emp.firstName} ${emp.lastName}`,
    //                     status: "Absent",
    //                     reason: `No clock-in for ${start.toLocaleDateString('en-GB')}`
    //                 };
    //             })
    //         );

    //         return res.json({
    //             success: true,
    //             message: "Attendance data fetched successfully.",
    //             data: attendanceData
    //         });

    //     } catch (error) {
    //         console.error("Error fetching attendance:", error.message);
    //         return res.status(500).json({
    //             success: false,
    //             message: "Server error while fetching attendance.",
    //             error: error.message
    //         });
    //     }
    // };


    // const freelancerClockHistory = async (req, res) => {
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

const getShopEmployeeAttendanceStatus = async (req, res) => {
  try {
    const { shopId } = req.body;
    if (!shopId || !mongoose.Types.ObjectId.isValid(shopId)) {
      return res.status(400).json({ success: false, message: "Valid shop ID is required." });
    }

    const now = moment().tz('Asia/Kolkata');
    const startOfDay = moment(now).startOf('day').toDate();
    const endOfDay = moment(now).endOf('day').toDate();

    const employees = await Employee.find({ shopName: shopId }).lean();
    const freelancers = await Freelancer.find({ shopName: shopId }).lean();

    const allWorkers = [
      ...employees.map(e => ({ ...e, type: 'employee' })),
      ...freelancers.map(f => ({ ...f, type: 'freelancer' })),
    ];

    const allIds = allWorkers.map(w => w._id);

    const clocks = await Clock.find({
      empId: { $in: allIds },
      clockIn: { $gte: startOfDay, $lte: endOfDay }
    }).lean();

    const clockMap = {};
    clocks.forEach(clock => {
      const key = clock.empId.toString();
      if (!clockMap[key]) clockMap[key] = [];
      clockMap[key].push(clock);
    });

    const leaves = await Leave.find({
      empId: { $in: allIds },
      date: { $gte: startOfDay, $lte: endOfDay }
    }).lean();

    const leaveMap = {};
    leaves.forEach(leave => {
      leaveMap[leave.empId.toString()] = leave;
    });

    const attendanceData = allWorkers.map(worker => {
      const empIdStr = worker._id.toString();
      const fullName = `${worker.firstName} ${worker.lastName || ''}`.trim();

      if (leaveMap[empIdStr]) {
        return {
          empId: worker._id,
          fullName,
          status: leaveMap[empIdStr].attendanceStatus || "Leave",
          reason: `Leave marked for ${moment(startOfDay).format('DD/MM/YYYY')}`,
          type: worker.type,
        };
      }

      if (clockMap[empIdStr] && clockMap[empIdStr].length > 0) {
        const clock = clockMap[empIdStr][0];
        const clockInTime = moment(clock.clockIn).tz('Asia/Kolkata');
        const clockOutTime = clock.clockOut ? moment(clock.clockOut).tz('Asia/Kolkata') : null;
        const duration = clockOutTime ? moment.duration(clockOutTime.diff(clockInTime)) : moment.duration(0);
        const hours = String(Math.floor(duration.asHours())).padStart(2, '0');
        const minutes = String(duration.minutes()).padStart(2, '0');
        const seconds = String(duration.seconds()).padStart(2, '0');

        return {
          empId: worker._id,
          fullName,
          status: "Present",
          reason: `Clock-in at ${clockInTime.format("hh:mm A")}`,
          attendance: {
            id: clock._id,
            date: clockInTime.format("YYYY-MM-DD"),
            clockIn: clockInTime.format("hh:mm A"),
            clockOut: clockOutTime ? clockOutTime.format("hh:mm A") : "Not Clocked Out",
            totalHours: clockOutTime ? `${hours}:${minutes}:${seconds}` : "N/A",
          },
          type: worker.type,
        };
      }

      return {
        empId: worker._id,
        fullName,
        status: "Absent",
        reason: `No clock-in or leave found for ${moment(startOfDay).format('DD/MM/YYYY')}`,
        type: worker.type,
      };
    });

    return res.json({
      success: true,
      message: "Attendance data fetched successfully.",
      data: attendanceData,
    });
  } catch (error) {
    console.error("Error fetching attendance:", error.message);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching attendance.",
      error: error.message,
    });
  }
};




    // get all employee leave history
    const getAllEmployeesLeaveHistory = async (req, res) => {
        try {
            const leaves = await Leave.find({})
                .sort({ date: -1 })
                .populate({
                    path: "empId",
                    select: "firstName lastName shopName",
                    populate: {
                        path: "shopName",
                        select: "shopName", // Adjust field name based on your Freelancer schema
                    }
                });

            if (!leaves.length) {
                return res.json({
                    success: true,
                    message: "No leave records found.",
                    data: []
                });
            }

            const formatted = leaves.map((item) => ({
                _id: item._id,
                empId: item.empId?._id,
                employeeName: `${item.empId?.firstName || ""} ${item.empId?.lastName || ""}`,
                shopName: item.empId?.shopName || "N/A",
                date: item.date.toLocaleDateString("en-GB"),
                attendanceStatus: item.attendanceStatus,
                createdAt: item.createdAt
            }));

            return res.json({
                success: true,
                message: "All employee leave history fetched successfully.",
                data: formatted
            });
        } catch (error) {
            console.error("Error fetching all leave history:", error.message);
            return res.status(500).json({
                success: false,
                message: "Server error fetching leave history.",
                error: error.message
            });
        }
    };

const getEmployeeLeaves = async (req, res) => {
  try {
    const empId = req.params.empId;

    if (!empId || !mongoose.Types.ObjectId.isValid(empId)) {
      return res.status(400).json({
        success: false,
        message: "Valid employee ID is required.",
      });
    }

    const leaves = await Leave.find({ empId }).sort({ date: -1 });

    const leaveCounts = leaves.reduce(
      (acc, leave) => {
        if (leave.attendanceStatus === "FullDayLeave") {
          acc.fullDay += 1;
        } else if (leave.attendanceStatus === "HalfDayLeave") {
          acc.halfDay += 1;
        }
        return acc;
      },
      { fullDay: 0, halfDay: 0 }
    );

    // Format each leave's date to only include YYYY-MM-DD in IST
    const formattedLeaves = leaves.map((leave) => ({
      _id: leave._id,
      empId: leave.empId,
      date: leave.date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), // ✅ Fixed date format
      attendanceStatus: leave.attendanceStatus,
      createdAt: leave.createdAt,
      updatedAt: leave.updatedAt,
    }));

    return res.status(200).json({
      success: true,
      message: "Employee leave records fetched successfully.",
      data: {
        leaves: formattedLeaves,
        leaveCounts,
        totalLeaves: leaveCounts.fullDay + leaveCounts.halfDay * 0.5,
      },
    });
  } catch (error) {
    console.error("Get Employee Leaves Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching employee leaves.",
      error: error.message,
    });
  }
};




    module.exports = {
        leaveApply,
        getLeave,
        makePresent,
        getShopEmployeeAttendanceStatus,
        getAllEmployeesLeaveHistory,
        getEmployeeLeaves
    };
