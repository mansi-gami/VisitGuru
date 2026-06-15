const { Router } = require("express");
const { book, getBookservice, getBookingservicebyShop,getCompletedBookingsByUser , getBookingbyshop, userGetbookforAdmin, completedList, completedSummary, getAllBookedCityNames,getVendorDeclinedTasksDatewise } = require("../controller/bookservice.controller");
const router = Router();
const verifyJWT = require("../middleware/freelancer.middleware.js");
const { upload } = require("../middleware/multer.middleware.js");
 
router.route("/userbook").post(upload.none(), book);
router.route("/userbookget").get(getBookservice);
router.route("/getBookingbyshop").post(verifyJWT, upload.none(), getBookingservicebyShop);
router.route("/bookbyshop").post(verifyJWT, getBookingbyshop);
router.route("/getBookingforAdmin").post(upload.none(), userGetbookforAdmin);
router.route("/completedTasklist").post(upload.none(), completedList);
router.post("/completedTaskSummary", completedSummary);
router.post("/groupByUser", getCompletedBookingsByUser);
router.get("/booked-city", getAllBookedCityNames);
 router.get("/taskdate/:shopID", getVendorDeclinedTasksDatewise);
module.exports = router;