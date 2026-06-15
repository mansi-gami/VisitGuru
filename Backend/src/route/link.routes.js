const express = require("express");
const { addLink, getLinks, deleteLink } = require("../controller/link.controller");

const router = express.Router();

// POST - Add Link
router.post("/add", addLink);

// GET - Fetch All Links
router.get("/get", getLinks);

// DELETE - Delete Link by ID
router.delete("/delete/:id", deleteLink);

module.exports = router;
