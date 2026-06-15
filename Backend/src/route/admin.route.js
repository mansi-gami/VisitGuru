const { Router } = require("express");
const router = Router();
const { upload } = require("../middleware/multer.middleware.js");
const { register, login, updateAdmin, adminByID,updatePassword} = require("../controller/admin.controller.js");

router.route("/register").post(upload.single("image"), register);
router.route("/login").post(upload.none(), login);
router.route("/updateAdmin/:id").post(upload.single('image'), updateAdmin);
router.route("/getAdmin").post(upload.none(), adminByID);
router.put("/pass", updatePassword);

module.exports = router;