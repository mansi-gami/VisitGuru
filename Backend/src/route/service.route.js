const { Router } = require("express");
const { upload } = require("../middleware/multer.middleware.js");
const verifyJWT = require("../middleware/freelancer.middleware.js");
const isAdmin = require('../middleware/isAdmin.js');
const authMiddleware = require("../middleware/auth");
const { addServiceByCategory, getService, getServicebyShop, getServicebyCategory, updateService, deleteService, addMultipleServices, getServiceByCategoryAndVendor, addVendorServiceOnly, updateVendorService, deleteVendorService,updateMultipleServices } = require("../controller/service.controller.js");
const router = Router();

router.route("/addService").post(upload.none(), addServiceByCategory , verifyJWT);
router.route("/getService").get(getService);
router.route("/getServicebyShop").post(upload.none(), verifyJWT, getServicebyShop ,isAdmin);
router.route("/getServicebyCat").post(upload.none(), getServicebyCategory);
router.route("/updateService/:id").patch(upload.none(), updateService);
router.route("/deleteService").delete(upload.none(), deleteService);
router.post("/add-multiple", addMultipleServices);
router.post("/getServiceByCategoryAndVendor", getServiceByCategoryAndVendor );
router.post("/addvenderservice", addVendorServiceOnly);
router.patch("/update/:id", updateVendorService);
router.delete("/delete/:id", deleteVendorService);
router.patch("/updateMultipleServices", updateMultipleServices);






module.exports = router;

// serviceName
// price
// category   67ca8c99cc508a0d335f8667
// shopId 6837fb2613a76366ff450135