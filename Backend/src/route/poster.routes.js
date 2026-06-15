const express = require("express");
const router = express.Router();
const posterController = require("../controller/poster.controlle");
const { upload } = require("../middleware/multer.middleware.js");


router.post("/add", upload.single("image"), posterController.addPoster);
router.patch("/update/:id", upload.single("image"), posterController.updatePoster);
router.get("/all", posterController.getPosters);
router.delete("/delete/:id", posterController.deletePoster);
router.post('/reorder', posterController.reorderPosters);
router.post("/position" , posterController.updatePoster)
module.exports = router;
