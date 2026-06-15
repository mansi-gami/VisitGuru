const cron = require("node-cron");
const moment = require("moment-timezone");
const Clock = require("../model/clock.model");
const Employee = require("../model/employee.model");
const { sendNotification } = require("../utils/Notification.js");

const TIMEZONE = "Asia/Kolkata";

// 🕙 Runs every day at 10:00 PM IST
cron.schedule(
  "0 22 * * *", // 10:00 PM in 24h format
  async () => {
    try {
      const startOfDayUTC = moment.tz(TIMEZONE).startOf("day").utc().toDate();
      const endOfDayUTC = moment.tz(TIMEZONE).endOf("day").utc().toDate();

      // ✅ Find all clock-ins for today with NO clockOut
      const incompleteClocks = await Clock.find({
        clockIn: { $gte: startOfDayUTC, $lte: endOfDayUTC },
        clockOut: { $exists: false },
      });

      if (!incompleteClocks.length) {
        console.log("✅ No pending clock-outs today.");
        return;
      }

      // Find employee details and send notification
      for (const clock of incompleteClocks) {
        const employee = await Employee.findById(clock.empId);
        if (!employee || !employee.fcmToken) continue;

        await sendNotification({
          token: employee.fcmToken,
          title: "Reminder: Clock-Out Pending",
          description: "You haven't clocked out today. Please remember to do so.",
          userId: employee._id.toString(),
          userType: "employee",
        });
      }

      console.log(`📨 Clock-out reminders sent to ${incompleteClocks.length} employees.`);
    } catch (error) {
      console.error("❌ Error in 10PM clock-out reminder:", error.message);
    }
  },
  {
    timezone: TIMEZONE, // Ensures the job runs at 10 PM IST
  }
);
