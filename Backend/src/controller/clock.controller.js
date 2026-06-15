const { default: mongoose } = require("mongoose");
const { Clock } = require("../model/clock.model");
const { Employee } = require("../model/employee.model");

//ClockIn
const clockIn = async (req, res) => {
    try {
        const fcmToken = req.params.fcmToken;

        await User.findByIdAndUpdate(req.user._id, {
            $set: {
                fcmToken,
            },
        });

        // Check if the user has already clocked in for the current day
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        const existingClockIn = await Clock.findOne({
            userId: req.user.id,
            clockIn: {
                $gte: startOfDay,
                $lte: endOfDay,
            },
        });

        if (existingClockIn) {
            return res.json({
                success: false,
                message: "User has already clocked in for today.",
            });
        }

        // If the user hasn't clocked in for the current day, proceed with clocking in
        const data = await Clock.create({
            userId: req.user.id,
            clockIn: new Date(),
        });

        await User.findByIdAndUpdate(req.user._id, {
            clockId: data._id,
        });

        res.json({
            success: true,
            message: "ClockIn Successfully.",
        });
    } catch (e) {
        res.json({
            success: false,
            message: e.message,
        });
    }
};

// const clockOut = async (req, res) => {
//   try {
//     const user = await User.findById(req.user._id);

//     console.log(user, " userData")
//     await Clock.findByIdAndUpdate(user.clockId, {
//       clockOut: new Date(),
//     });

//     res.json({
//       success: true,
//       message: "ClockOut Successfully.",
//     });
//   } catch (e) {
//     res.json({
//       success: false,
//       message: e.message,
//     });
//   }
// };

// const clockHistory = async (req, res) => {
//   try {
//     const data = await Clock.aggregate([
//       {
//         $match: {
//           userId: new mongoose.Types.ObjectId(req.user._id),
//         },
//       },
//       {
//         $project: {
//           userId: 0,
//           __v: 0,
//         },
//       },
//       {
//         $sort: {
//           _id: -1,
//         },
//       },
//     ]);

//     res.json({
//       success: true,
//       message: "Data Featch Successfully.",
//       data,
//     });
//   } catch (e) {
//     res.json({
//       success: false,
//       message: e.message,
//     });
//   }
// };

// const AllHistory = async (req, res) => {
//   try {
//     const data = await Clock.aggregate([
//       {
//         $lookup: {
//           from: "users",
//           localField: "userId",
//           foreignField: "_id",
//           as: "user",
//         },
//       },
//       {
//         $unwind: "$user", // Unwind the user array to get the first element
//       },
//       {
//         $lookup: {
//           from: "technologies",
//           localField: "user.technology",
//           foreignField: "_id",
//           as: "technologyDetails"
//         }
//       },
//       {
//         $unwind: "$technologyDetails", // Unwind the technologyDetails array to get the first element
//       },
//       {
//         $addFields: {
//           "user.technology": "$technologyDetails.name" // Set the technology field to the technology name
//         }
//       },
//       {
//         $project: {
//           clockIn: 1,
//           clockOut: 1,
//           user: {
//             firstName: 1,
//             lastName: 1,
//             technology: 1,
//             mobile: 1,
//             image: 1,
//           },
//         },
//       },
//       {
//         $sort: {
//           _id: -1,
//         },
//       },
//     ]);

//     res.json({
//       success: true,
//       message: "Data Fetched Successfully.",
//       data,
//     });
//   } catch (e) {
//     res.json({
//       success: false,
//       message: e.message,
//     });
//   }
// };

module.exports = { clockIn };
// module.exports = { clockIn, clockOut, clockHistory, AllHistory};