const { Router } = require("express");
const { upload } = require("../middleware/multer.middleware.js");
const verifyJWT = require("../middleware/freelancer.middleware.js");
const { addUser, userGetbyId, getallUser } = require("../controller/user.controller.js");
const router = Router();

// secure routes
router.route("/addUser").post(upload.none(), addUser);
router.route("/getUserbyId").post(upload.none(), userGetbyId);
router.route("/getAlluser").get(getallUser);

module.exports = router;
