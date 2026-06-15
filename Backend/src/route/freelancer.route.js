const { Router } = require("express");
const { upload } = require("../middleware/multer.middleware.js");
const { addFreelancer, getallFrelancer, flogin, fverify, updateShop, shopImg, addCategory,vgetVendorCompletedServiceCountvender, freelancerget, deleteCatbyShop, generateformLink, freelancerClockin, freelancerclockOut, freelancerClockHistory, updateFreelancerClockHistory, blockUnblockFreelancer, getTodayClockHistoryByFreelancer, vendorClockHistory, getVendorCompletedServiceCount, getVendorCompletedServiceCountvender, deleteVendorByAdmin } = require("../controller/freelancer.controller");
const verifyJWT = require("../middleware/freelancer.middleware.js");
const verifyFreelancerAccess = require("../middleware/verifyFreelancerAccess.js");
const { clockHistory } = require("../controller/emp.controller.js");
const router = Router();

// secure routes
router.route("/addFreelancer").post(upload.none(), verifyJWT, verifyFreelancerAccess, addFreelancer);
router.route("/addCategory").post(upload.none(), verifyJWT, verifyFreelancerAccess, addCategory);
router.route("/getAllfreelancer").get(getallFrelancer);
router.route("/getfreelancer").get(verifyJWT, freelancerget);
router.route("/block/:freelancerId").put(blockUnblockFreelancer);
router.route("/flogin").post(upload.none(), flogin);
router.route("/fverify").post(upload.none(), fverify);
router.route("/updateShop").post(verifyJWT, verifyFreelancerAccess, upload.none(), updateShop);
router.route("/generateLink").post(verifyJWT, upload.none(), generateformLink);
router.route("/deletecatByshop").delete(verifyJWT, upload.none(), deleteCatbyShop);
router.route("/freelancerclockin").post(verifyJWT, upload.none(), freelancerClockin);
router.route("/freelancerclockout").post(verifyJWT, upload.none(), freelancerclockOut);
router.route("/freelancerClockHistory").post(upload.none(), freelancerClockHistory);
router.route("/updateFreelancerClockHistory").patch(upload.none(), updateFreelancerClockHistory);
router.route("/FreelancernewClockHistory").post(getTodayClockHistoryByFreelancer);
router.route("/clock").post(vendorClockHistory);
router.get("/getVendor/:shopID", getVendorCompletedServiceCount);
router.get("/summary/:shopID", getVendorCompletedServiceCountvender);
router.delete("/vendor/:vendorId", deleteVendorByAdmin);
router.get("/dsummary/:shopID", vgetVendorCompletedServiceCountvender);


router
    .route("/profileUpdate")
    .patch(verifyJWT, upload.single("image"), shopImg);

module.exports = router;
