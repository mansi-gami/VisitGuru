const { Freelancer } = require("../model/freelancer.model");


const verifyFreelancerAccess = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const user = await Freelancer.findById(userId);

        if (!user || user.isBlocked) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Your account is blocked.",
            });
        }

        next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Middleware error.",
            error: error.message,
        });
    }
};

module.exports = verifyFreelancerAccess;
