const express = require("express");
const router = express.Router();
const { getVendorRateCards, updateVendorRateCard, deleteVendorRateCard,addVendorRateCard ,getVendorOwnRateCard} = require("../controller/VenderrateCardController");
const verifyJWT = require("../middleware/freelancer.middleware.js");

// Get vendor's rate cards

router.get('/getvVendorRatecard', verifyJWT, getVendorRateCards);
router.post('/addVendorRatecard', verifyJWT, addVendorRateCard);
router.get('/getVendorRatecard', verifyJWT, getVendorOwnRateCard);
router.put('/update/:id', verifyJWT, updateVendorRateCard);
router.delete('/delete/:id', verifyJWT, deleteVendorRateCard);
module.exports = router;
