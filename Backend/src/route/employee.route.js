const { Router } = require("express");
const { upload } = require("../middleware/multer.middleware.js");
const { addEmp, getEmp, getEmpbyid, updateEmp, sendOTP, loginEmp, verifyEmp, empClockin, empClockout, clockHistory, getEmpPro, updateEmployee, getEmployee, updateClockHistory, setClockHistory, getTodayClockHistory, getTodayClockHistoryByFreelancer, deleteEmp, taskGetemp, getTasksByEmployee } = require("../controller/emp.controller");
const router = Router();
const verifyJWT = require("../middleware/freelancer.middleware.js");
const empverifyJWT = require("../middleware/employee.middleware.js");

router.route("/addEmp").post(verifyJWT, upload.none(), addEmp);
router.route('/getEmp').get(getEmp)
router.route('/getEmpbyId').post(verifyJWT, upload.none(), getEmpbyid)
router.route('/update/:id').post(verifyJWT, upload.none(), updateEmp)
router.route('/sendOtp').post(verifyJWT, upload.none(), sendOTP)
router.route('/loginEmp').post(upload.none(), loginEmp)
router.route('/verifyEmp').post(upload.none(), verifyEmp)
router.route("/empClockin").post(upload.none(), empverifyJWT, empClockin);
router.route("/empClockOut").post(upload.none(), empverifyJWT, empClockout);
router.route("/empClockHistory").post(upload.none(), clockHistory);
router.route("/updateEmpClockHistory").post(upload.none(), updateClockHistory);
router.route("/getEmpPro").post(empverifyJWT, upload.single('image'), getEmpPro);
router.route('/updateEmpData').post(empverifyJWT, upload.none(), updateEmployee)
router.route('/getEmpbyIdforemp').post(empverifyJWT, upload.none(), getEmployee)
router.post('/clock-history', getTodayClockHistory);
router.post('/set', setClockHistory);
router.route("/updateFreelancernewkHistory" , getTodayClockHistoryByFreelancer).patch(upload.none(), );
router.delete('/employee/:id', deleteEmp);
router.get("/taskGetemp/:empId", getTasksByEmployee);


module.exports = router;
