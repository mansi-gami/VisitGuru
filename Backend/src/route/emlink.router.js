const express = require("express");
const { eaddLink, egetLinks, edeleteLink } = require("../controller/emlink.controller");

const router = express.Router();



// POST - Add Link
router.post("/emadd", eaddLink);

// GET - Fetch All Links
router.get("/emget", egetLinks);

// DELETE - Delete Link by ID
router.delete("/emdelete/:id", edeleteLink);

module.exports = router;
