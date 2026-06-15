const cron = require("node-cron");
const moment = require("moment-timezone");
const Clock = require("../model/clock.model");
const Employee = require("../model/employee.model");
const { sendNotification } = require("../utils/Notification.js");

const TIMEZONE = "Asia/Kolkata";

// Runs every day at 8 PM IST
cron.schedule(
  "0 20 * * *", // 20:00 hours (8 PM) daily (server time, see note below)
  async () => {
    try {
      // Get today's date range in UTC for query
      const startOfDayUTC = moment.tz(TIMEZONE).startOf("day").utc().toDate();
      const endOfDayUTC = moment.tz(TIMEZONE).endOf("day").utc().toDate();

      // Find employees who have clocked in today
      const clockedInEmpIds = await Clock.find({
        clockIn: { $gte: startOfDayUTC, $lte: endOfDayUTC },
      }).distinct("empId");

      // Find employees who have NOT clocked in today
      const employeesToNotify = await Employee.find({
        _id: { $nin: clockedInEmpIds },
        fcmToken: { $exists: true, $ne: null }, // Make sure token exists
      });

      console.log(
        `Sending notifications to ${employeesToNotify.length} employees who have not clocked in today`
      );

      for (const emp of employeesToNotify) {
        if (!emp.fcmToken) continue;

        await sendNotification({
          token: emp.fcmToken,
          title: "Reminder: Please clock in!",
          description:
            "You have not clocked in today. Please remember to clock in your attendance.",
          freelancerId: emp._id.toString(), // Or employeeId, adapt as needed
        });
      }
    } catch (error) {
      console.error("Error in sending clock-in reminders:", error);
    }
  },
  {
    timezone: TIMEZONE, // Ensure the job runs at 8 PM IST regardless of server timezone
  }
);
