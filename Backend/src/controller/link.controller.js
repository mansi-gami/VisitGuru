const Link = require("../model/link.model");

// Add new link
const addLink = async (req, res) => {
  try {
    const { title, link } = req.body;

    if (!title || !link) {
      return res
        .status(400)
        .json({ success: false, message: "Title and Link are required" });
    }

    const newLink = await Link.create({ title, link });

    res.status(201).json({
      success: true,
      message: "Link added successfully",
      data: newLink,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error adding link",
      error: error.message,
    });
  }
};

// Get all links
const getLinks = async (req, res) => {
  try {
    const links = await Link.find().sort({ createdAt: 1 }); // ascending order (oldest first)
    res.status(200).json({
      success: true,
      message: "Links fetched successfully",
      data: links,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching links",
      error: error.message,
    });
  }
};


// Delete link
const deleteLink = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
      return res
        .status(400)
        .json({ success: false, message: "Valid link _id is required" });
    }

    const deleted = await Link.findByIdAndDelete(id);

    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Link not found" });
    }

    res.status(200).json({
      success: true,
      message: "Link deleted successfully",
      data: deleted,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting link",
      error: error.message,
    });
  }
};

module.exports = { addLink, getLinks, deleteLink };
