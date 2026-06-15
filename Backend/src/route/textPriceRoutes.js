const express = require("express");
const router = express.Router();
const {
  createTextPrice,
  getAllTextPrices,
  getTextPriceById,
  updateTextPrice,
} = require("../controller/textPriceController");

// POST   /api/textprice       → create
// GET    /api/textprice       → get all
// GET    /api/textprice/:id   → get one
// PUT    /api/textprice/:id   → update
router.post("/price", createTextPrice);
router.get("/", getAllTextPrices);
router.get("/:id", getTextPriceById);
router.put("/update/:id", updateTextPrice);

module.exports = router;
