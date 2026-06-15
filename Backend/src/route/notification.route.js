const express = require("express");
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { upload } = require("../middleware/multer.middleware"); // Import your multer setup

const {
  getAllNotifications,
  getNotificationsByEmployee,
  sendNotificationToVendor,
  getNotificationHistory,
  selectsendNotification,
  startNotificationJobs ,
  startTaskNotificationJobs,
  deleteAllNotifications
} = require("../controller/notification.controller");

// ✅ Get all notifications for admin panel
router.get("/getAll", authMiddleware, getAllNotifications);
router.delete('/delete-all', authMiddleware, deleteAllNotifications);

// ✅ Get employee-specific notifications
router.get("/employee/:empId", getNotificationsByEmployee);

// ✅ Send notification to vendor/employee/user (supports video file upload)
router.post("/vendor", upload.single("video"), sendNotificationToVendor);

// ✅ Notification history for admin
router.get("/history", getNotificationHistory);

// ✅ Select & notify vendors/employees/users
router.post("/notify", selectsendNotification);

router.get("/start", (req, res) => {
  try {
    startNotificationJobs();
    res.json({ success: true, message: "Notification jobs started successfully!" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get("/tasknotifications", async (req, res) => {
  try {
    startTaskNotificationJobs();
    return res.status(200).json({
      success: true,
      message: "Task notification cron job started successfully.",
    });
  } catch (error) {
    console.error("Error starting task notification cron:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to start task notification cron.",
      error: error.message,
    });
  }
});
module.exports = router;
