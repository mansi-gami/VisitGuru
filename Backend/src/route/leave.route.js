const { Router } = require("express");
const { upload } = require("../middleware/multer.middleware.js");
const { leaveApply, getLeave, makePresent, getShopEmployeeAttendanceStatus,getEmployeeLeaves, getAllEmployeesLeaveHistory } = require("../controller/leave.controller.js");
const router = Router();

// secure routes
router.route("/applyLeave").post(upload.none(), leaveApply);
router.route("/getLeave").get(upload.none(), getLeave);
router.route("/makePresentAbsent").post(upload.none(), makePresent);
router.route("/PresentAbsentforShopwiseEmp").post(upload.none(), getShopEmployeeAttendanceStatus);
router.route("/allLeaveHistory").get(upload.none(), getAllEmployeesLeaveHistory);
router.get("/data/:empId", getEmployeeLeaves);

module.exports = router;
