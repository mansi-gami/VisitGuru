const { Router } = require("express");
const { upload } = require("../middleware/multer.middleware.js");
const { addCategory, getCategory, getcategoryByshop, getcategoryShop, editCategory, deleteCategory } = require("../controller/category.controller");
const verifyJWT = require("../middleware/freelancer.middleware.js");
const router = Router();

router.route("/addCategory").post(upload.single("catimg"), addCategory);
router.route("/getCategory").get(getCategory);
router.route('/getCatbyShop').get(verifyJWT, getcategoryByshop)
router.route('/getCatbyadmin/:id').get(getcategoryShop)
router.route('/editCategory/:id').patch(upload.single("catimg"), editCategory)
router.route("/deleteCategory").delete(upload.none(), deleteCategory);


module.exports = router;
