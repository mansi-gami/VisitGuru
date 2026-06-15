const express = require('express')
const app = express()
const cookieParser = require('cookie-parser')
const cors = require('cors')
const bodyParser = require('body-parser')
app.use(bodyParser.json())
const path = require("path");

app.get('/', (req, res) => {
    res.send("Comming Soooooooonnn...................")
})

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use(cookieParser());
app.use(cors({
  origin: ["http://localhost:3000", "https://visitguru.in"],
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true
}));


// require("../src/middleware/clockoutReminderJob.js");
// require("../src/middleware/sendClockinReminders.js");



app.get('/app-ads.txt', (req, res) => {
  res.sendFile(path.join(__dirname, 'app-ads.txt'));
});


const cityRoutes = require('./route/city.route.js')
const categoryRoutes = require('./route/category.route.js')
const freelancerRoutes = require('./route/freelancer.route.js')
const employeeRoutes = require('./route/employee.route.js')
const contactRoutes = require('./route/contact.route.js')
const serviceRoutes = require('./route/service.route.js')
const userRoutes = require('./route/user.route.js')
const bookserviceRoutes = require('./route/bookservice.route.js')
const ratecardRoutes = require('./route/ratecard.route.js')
const assignTaskRoutes = require('./route/vendorassign.route.js')
const invoiceRoutes = require('./route/invoice.route.js')
const adminRoutes = require('./route/admin.route.js')
const leaveRoutes = require('./route/leave.route.js')
const directinviceRoutes = require('./route/directInvoice.route.js')
const notification = require('./route/notification.route.js')
const textPriceRoutes = require("./route/textPriceRoutes.js");
const planRoutes = require('./route/plan.routes.js');
const vendorratecardRoutes = require('./route/venderrateCardRoutes')
const linkRoutes = require('./route/link.routes.js');
const posterRoutes = require("./route/poster.routes.js");
const subscriptionRoutes = require("./route/subscription.routes.js");
const emlinkRoutes = require('./route/emlink.router.js');
const { startNotificationJobs} = require('./controller/notification.controller.js')
const { startTaskNotificationJobs} = require('./controller/notification.controller.js')


app.use('/api/v1/plans', planRoutes);
app.use("/api/v1/subscription", subscriptionRoutes);
app.use("/api/textprice", textPriceRoutes);
app.use("/api/v1/posters", posterRoutes);
app.use('/api/v1/city', cityRoutes)
app.use('/api/v1/category', categoryRoutes)
app.use('/api/v1/freelancer', freelancerRoutes)
app.use('/api/v1/employee', employeeRoutes)
app.use('/api/v1/contact', contactRoutes)
app.use('/api/v1/service', serviceRoutes)
app.use('/api/v1/user', userRoutes)
app.use('/api/v1/bookservice', bookserviceRoutes)
app.use('/api/v1/ratecard', ratecardRoutes)
app.use('/api/v1/assign', assignTaskRoutes)
app.use('/api/v1/invoice', invoiceRoutes)
app.use('/api/v1/admin', adminRoutes)
app.use('/api/v1/leave', leaveRoutes)
app.use('/api/v1/directinvoice', directinviceRoutes)
app.use('/api/v1/notification', notification)
app.use('/api/v1/vratecard', vendorratecardRoutes)
app.use("/api/v1/link", linkRoutes);
app.use("/api/v1/emlink", emlinkRoutes);


// if (!global.cronStarted) {
//   global.cronStarted = true;
//   startTaskNotificationJobs();
//   startNotificationJobs();
//   console.log("✅ Cron jobs started once only.");
// }

module.exports = app
