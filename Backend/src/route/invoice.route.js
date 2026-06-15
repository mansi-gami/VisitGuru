const { Router } = require("express");
const { upload } = require("../middleware/multer.middleware.js");
const verifyJWT = require("../middleware/freelancer.middleware.js");
const { createInvoice, getInvoice, updateInvoice, updateChargesAndDiscount,updateInvoiceStatus, createInvoiceForEmployee, getInvoiceForEmployee, completeInvoice } = require("../controller/invoice.controller.js");
const empverifyJWT = require("../middleware/employee.middleware.js");
const router = Router();

router.route("/createInvoice").post(verifyJWT, upload.none(), createInvoice);
router.post("/complete", completeInvoice);
router.route("/createEmployeeInvoice").post(empverifyJWT , upload.none(), createInvoiceForEmployee);
router.route("/getEmployeeInvoice").post( upload.none(), getInvoiceForEmployee);
router.route("/getInvoice").post(verifyJWT, upload.none(), getInvoice);
router.route("/upDateInvoice").post(upload.none(), updateInvoice);
router.route("/updatecharges").patch(upload.none(), updateChargesAndDiscount);
router.patch('/updateInvoiceStatus', updateInvoiceStatus);




module.exports = router;
