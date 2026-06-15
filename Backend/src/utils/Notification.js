// const Notification = require("../model/notification.model.js");
// const admin = require("firebase-admin");
// const { Freelancer } = require("../model/freelancer.model.js");
// const serviceAccount = require("./notification.json");

// admin.initializeApp({
//     credential: admin.credential.cert(serviceAccount),
// });

// const sendNotification = async (shopId, title, description) => {
//     console.log(shopId, title, description, "data");
//     try {
//         await Notification.create({
//             shopId,
//             title,
//             description,
//         });

//         const user = await Freelancer.findById(shopId);
//         const fcmToken = user.fcmToken;

//         const message = {
//             notification: {
//                 title: title,
//                 body: description,
//             },
//             token: fcmToken,
//         };

//         admin
//             .messaging()
//             .send(message)
//             .then((response) => {
//                 console.log("Successfully sent message:", response);
//             })
//             .catch((error) => {
//                 console.error("Error sending message:", error);
//             });
//     } catch (error) {
//         console.error("Error:", error.message);
//         return null;
//     }
// };

// module.exports = { sendNotification };

const Notification = require("../model/notification.model.js");
const admin = require("firebase-admin");
const { Freelancer } = require("../model/freelancer.model.js");
const serviceAccount = require("./notification.json");
const mongoose = require("mongoose");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// const sendNotification = async (shopIDData) => {
//     const { token, title, description } = shopIDData;

//     console.log("Received Token:", token);
//     console.log("Received Title:", title);
//     console.log("Received Description:", description);

//     try {
//         // Validate inputs
//         if (!title || !description) {
//             console.error("Title or description is empty.");
//             return { success: false, error: "Title or description is empty." };
//         }

//         if (!token || token === "") {
//             console.error("Invalid token");
//             return { success: false, error: "Invalid token" };
//         }

//         // Fetch freelancer by fcmToken
//         const freelancer = await Freelancer.findOne({ fcmToken: token });
//         if (!freelancer) {
//             console.error("Freelancer not found");
//             return { success: false, error: "Freelancer not found" };
//         }

//         // Save notification to DB
//         const notification = await Notification.create({
//             recipientType: 'freelancer',
//             recipientId: freelancer._id,
//             title: title,
//             body: description,
//             fcmToken: token,
//             status: 'pending'
//         });
//         console.log("Notification saved to DB:", notification);

//         // Prepare message payload
//         const message = {
//             notification: {
//                 title: title,
//                 body: description,
//             },
//             token: token,
//             data: {
//                 notificationId: notification._id.toString(),
//                 type: 'freelancer_notification',
//                 click_action: 'FLUTTER_NOTIFICATION_CLICK'
//             }
//         };

//         // Send Push Notification
//         try {
//             const response = await admin.messaging().send(message);
//             console.log("Successfully sent message", response);
            
//             // Update notification status
//             notification.status = 'delivered';
//             await notification.save();
            
//             return { 
//                 success: true,
//                 notificationId: notification._id,
//                 message: "Notification sent successfully"
//             };
//         } catch (error) {
//             console.error("Error sending push notification:", error);
            
//             // Update notification status
//             notification.status = 'failed';
//             notification.error = error.message;
//             await notification.save();
            
//             return { 
//                 success: false, 
//                 error: "Error sending push notification",
//                 details: error.message 
//             };
//         }

//     } catch (error) {
//         console.error("Error:", error);
//         return { 
//             success: false, 
//             error: error.message 
//         };
//     }
// };
const sendNotification = async (shopIDData) => {
    const { token, title, description, freelancerId, employeeId, recipientType = "freelancer" } = shopIDData;

    console.log("Received Token:", token);
    console.log("Received Title:", title);
    console.log("Received Description:", description);
    console.log("Recipient Type:", recipientType);

    try {
        // Validate inputs
        if (!title || !description) {
            console.error("Title or description is empty.");
            return { success: false, error: "Title or description is empty." };
        }

        if (!token) {
            console.error("Invalid token");
            return { success: false, error: "Invalid token" };
        }

        // Save notification to DB
        const notification = await Notification.create({
            recipientType, // "freelancer" or "employee"
            recipientId: recipientType === "freelancer" ? freelancerId : employeeId,
            title,
            body: description,
            fcmToken: token,
            status: "pending",
        });

        console.log("Notification saved to DB:", notification);

        // Message payload
        const message = {
            notification: {
                title,
                body: description,
            },
            token,
            data: {
                notificationId: notification._id.toString(),
                type: `${recipientType}_notification`,
                click_action: "FLUTTER_NOTIFICATION_CLICK",
            },
        };

        // Send Push Notification
        try {
            const response = await admin.messaging().send(message);
            console.log("Successfully sent message", response);

            notification.status = "delivered";
            await notification.save();

            return {
                success: true,
                notificationId: notification._id,
                message: "Notification sent successfully",
            };
        } catch (error) {
            console.error("Error sending push notification:", error);

            notification.status = "failed";
            notification.error = error.message;
            await notification.save();

            return {
                success: false,
                error: "Error sending push notification",
                details: error.message,
            };
        }
    } catch (error) {
        console.error("Notification Error:", error);
        return {
            success: false,
            error: error.message,
        };
    }
};

const sendNotificationvender = async ({ token, title, description, freelancerId }) => {
  try {
    if (!token) {
      console.log("❌ FCM token missing");
      return;
    }

    const message = {
      notification: {
        title,
        body: description,
      },
      token,
    };

    await admin.messaging().send(message);
    console.log("✅ FCM Push Notification sent successfully");

    await Notification.create({
      shopID: freelancerId,
      title,
      body: description,
    });
  } catch (err) {
    console.error("❌ Error sending FCM push notification:", err.message);
  }
};


const sendNotificationToAll = async ({ title, description }) => { const freelancers = await Freelancer.find({ fcmToken: { $exists: true, $ne: "" } }); for (const freelancer of freelancers) { await sendNotification({ token: freelancer.fcmToken, title, description }); } };



const sendNotificationEmployee = async ({ token, title, description, employeeId }) => {
  try {
    if (!token) {
      console.log("❌ Employee FCM token missing");
      return { success: false, error: "Missing token" };
    }

    const message = {
      notification: {
        title,
        body: description,
      },
      token,
      data: {
        type: "employee_notification",
        employeeId: employeeId.toString(),
        click_action: "FLUTTER_NOTIFICATION_CLICK"
      }
    };

    const response = await admin.messaging().send(message);
    console.log(`✅ Sent to employee token ${token}`, response);

    // Save notification in DB
    await Notification.create({
      employeeID: employeeId,
      title,
      body: description,
      fcmToken: token,
    });

    return { success: true };
  } catch (err) {
    console.error("❌ FCM send error (Employee):", err.message);
    return { success: false, error: err.message };
  }
};


module.exports = { sendNotification ,sendNotificationvender,sendNotificationToAll,sendNotificationEmployee};
