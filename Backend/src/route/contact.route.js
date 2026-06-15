const { Router } = require("express");
const { upload } = require("../middleware/multer.middleware.js");
const { addContact, getContact } = require("../controller/contact.controller.js");
const router = Router();

// secure routes
router.route("/addContact").post(upload.none(), addContact);
router.route('/getContact').get(getContact)

module.exports = router;
