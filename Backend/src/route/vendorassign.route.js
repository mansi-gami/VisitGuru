const { Router } = require("express");
const { upload } = require("../middleware/multer.middleware.js");
const verifyJWT = require("../middleware/freelancer.middleware.js");
const { vendorassignTask, taskGetemp, ApproveStatus, DeclineStatus,taskCompletedByEmpGroupedByDate, CompleteStatus,getRejectedTaskCountByVendor, updateStatus, vendorassignTasktoself, rejectbyself, CompletedbyEmp, rescheduleByEmp, updateUserByBookingId, Getempdata} = require("../controller/vendorassign.controller.js");
const router = Router();
const empverifyJWT = require("../middleware/employee.middleware.js");

router.route("/assignTask").post(verifyJWT, upload.none(), vendorassignTask);
router.route("/taskGetemp").post(upload.none(), taskGetemp);
router.route("/rescheduletask").post(upload.none(), rescheduleByEmp);
router.route("/ApproveStatus").post(upload.none(), ApproveStatus);
router.route("/declineStatus").post(upload.none(), DeclineStatus);
router.route("/completeStatus").post(upload.none(), CompleteStatus);
router.route("/updateStatus").post(upload.none(), updateStatus);
router.route("/tasktoself").post(verifyJWT, upload.none(), vendorassignTasktoself);
router.route("/rejectbyself").post(verifyJWT, upload.none(), rejectbyself);
router.route("/completedtask").post(upload.none(), CompletedbyEmp);
router.put("/booking", updateUserByBookingId)
router.post("/getdata", Getempdata)
router.get("/getRejectedTaskCount/:shopID", getRejectedTaskCountByVendor);
router.post("/completed-tasks", taskCompletedByEmpGroupedByDate);


module.exports = router;
