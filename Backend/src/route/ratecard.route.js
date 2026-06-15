const { Router } = require("express");
const { upload } = require("../middleware/multer.middleware.js");
const verifyJWT = require("../middleware/freelancer.middleware.js");
const authMiddleware = require("../middleware/auth");
const {
  addRateCard,
  getRatecard,
  getAllRatecards,
  addVendorRateCard,
  getVendorOwnRateCard,
  getRatecardforAdmin,
  findratecard,
  updateRateCard,
  deleteRatecard,
  updateVendorRateCard,
  deleteVendorRateCard,
  updateMultipleRatecards
} = require("../controller/ratecard.controller.js");

const router = Router();

// Secure routes
router.post("/addRatecard", addRateCard);
router.post("/getRatecard", upload.none(),verifyJWT, getRatecard);
router.post("/getRatecardforAdmin", upload.none(), getRatecardforAdmin);
router.get("/findrate", findratecard);
router.patch("/updateRateCard", upload.none(), updateRateCard);
router.delete("/deleteRateCard", upload.none(), deleteRatecard);

// Vendor-specific ratecards
router.post("/addVendorRatecard", addVendorRateCard);
router.get("/getVendorRatecard", getVendorOwnRateCard);
router.get("/getAllRatecards", getAllRatecards);
router.put("/update/:ratecardId", updateVendorRateCard);
router.delete("/delete/:ratecardId", verifyJWT, deleteVendorRateCard);
router.put("/bulkupdate", updateMultipleRatecards);
module.exports = router;
