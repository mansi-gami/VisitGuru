const { User } = require("../model/user.model");
const { default: mongoose } = require("mongoose");

//Add User
const addUser = async (req, res) => {
    try {
        const { fullName, mobile, city, address, pincode } = req.body;

        // Validate required fields
        if (!fullName || !mobile || !city || !address || !pincode) {
            return res.status(400).json({
                success: false,
                message: "All fields are required: fullName, mobile, city, address, pincode."
            });
        }

        const user = await User.create({ fullName, mobile, city, address, pincode });

        return res.status(201).json({
            success: true,
            message: "User added successfully.",
            data: user
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error in code.",
            error: error.message
        });
    }
};


//User Get By ID
const userGetbyId = async (req, res) => {
    try {
        const id = req.body._id;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "User ID is required.",
            });
        }

        const data = await User.findById(id);

        if (!data) {
            return res.status(400).json({
                success: false,
                message: "User not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "User retrieved successfully.",
            data: data,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error in code.",
            error: error.message,
        });
    }
};

//Get All User
const {Bookservice} = require("../model/bookservice.model");
//Get All User
const getallUser = async (req, res) => {
  try {
    const users = await User.find().lean();

    const userWithBookings = await Promise.all(
      users.map(async (user) => {
        const bookings = await Bookservice.find({ userID: user._id })
          .populate({
            path: "serviceID.service",
            model: "Service",
            select: "serviceName price category",
            populate: {
              path: "category",
              model: "Category",
              select: "categoryName",
            },
          })
          .populate({
            path: "shopID",
            model: "Freelancer",
            select: "shopName",
          })
          .lean();

        let totalOrderAmount = 0;

        const formattedBookings = bookings.map((booking) => {
          const services = Array.isArray(booking.serviceID)
            ? booking.serviceID.map((svc) => {
                const price = Number(svc.service?.price || 0);
                const quantity = Number(svc.quantity || 1);
                const subtotal = price * quantity;
                totalOrderAmount += subtotal;

                return {
                  serviceId: svc.service?._id || null,
                  serviceName: svc.service?.serviceName || "N/A",
                  price,
                  quantity,
                  subtotal,
                  categoryName: svc.service?.category?.categoryName || "N/A",
                };
              })
            : [];

          return {
            bookingNumber: booking.bookingNumber || "N/A",
            status: booking.status || "Pending",
            shopName: booking.shopID?.shopName || "N/A",
            services,
            createdAt: booking.createdAt,
          };
        });

        return {
          _id: user._id,
          fullName: user.fullName,
          mobile: user.mobile,
          address: user.address,
          city: user.city,
          pincode: user.pincode,
          totalOrderAmount,
          bookings: formattedBookings,
        };
      })
    );

    res.json({
      success: true,
      message: "Users with their bookings and totals fetched successfully.",
      data: userWithBookings,
    });
  } catch (error) {
    console.error("Error in getAllUsers:", error);
    res.status(500).json({
      success: false,
      message: "Something went wrong.",
      error: error.message,
    });
  }
};



module.exports = { addUser, userGetbyId, getallUser };