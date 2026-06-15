const { Router } = require("express");
const { upload } = require("../middleware/multer.middleware.js");
const verifyJWT = require("../middleware/freelancer.middleware.js");
const { createInvoiceWithoutBooking,getShopInvoices,completeInvoice, getDirectInvoice, updateDirectInvoice, updateDirectInvoiceChargesAndDiscount ,completedDirectInvoiceList} = require("../controller/DirectInvoice.controller.js");

const router = Router();



router.route("/invoiceWithoutBooking").post(verifyJWT, upload.none(), createInvoiceWithoutBooking);
router.route("/getDirectInvoice").post(verifyJWT, upload.none(), getDirectInvoice);
router.route("/updateDirectInvoice").post(upload.none(), updateDirectInvoice);
router.route("/updateDirectInvoiceCharges").patch(upload.none(), updateDirectInvoiceChargesAndDiscount);
router.post("/completeddirect", completedDirectInvoiceList);
router.post("/shopinvoices", getShopInvoices);
router.post("/complete", completeInvoice);

module.exports = router;
