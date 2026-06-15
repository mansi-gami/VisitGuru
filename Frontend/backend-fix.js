const selectsendNotification = async (req, res) => {
  try {
    const {
      title,
      body,
      description,
      type,
      videoUrl,
      selectedIds,
    } = req.body;

    console.log("Request body:", req.body); // Debug log

    // Parse selectedIds safely with comprehensive error handling
    let ids = [];
    
    if (!selectedIds) {
      return res.status(400).json({
        success: false,
        message: "selectedIds is required",
      });
    }

    try {
      if (typeof selectedIds === "string") {
        ids = JSON.parse(selectedIds);
      } else if (Array.isArray(selectedIds)) {
        ids = selectedIds;
      } else {
        return res.status(400).json({
          success: false,
          message: "selectedIds must be an array or JSON string",
        });
      }
      
      // Ensure ids is an array
      if (!Array.isArray(ids)) {
        ids = [];
      }
      
      // Filter out any null/undefined values
      ids = ids.filter(id => id != null && id !== "");
      
    } catch (parseError) {
      console.error("JSON Parse Error:", parseError);
      return res.status(400).json({
        success: false,
        message: "selectedIds must be a valid JSON array string.",
      });
    }

    // Validate required fields
    const missingFields = [];
    if (!title || title.trim() === "") missingFields.push("title");
    if (!body || body.trim() === "") missingFields.push("body");
    if (!type || type.trim() === "") missingFields.push("type");
    if (!ids || ids.length === 0) missingFields.push("selectedIds");

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(", ")}`,
        debug: { 
          providedFields: req.body,
          parsedIds: ids,
          idsLength: ids ? ids.length : 0
        },
      });
    }

    // Validate and convert vendor IDs
    let vendorIds = [];
    try {
      vendorIds = ids.map((id) => {
        if (!id) throw new Error("Invalid ID");
        return new mongoose.Types.ObjectId(id);
      });
    } catch (idError) {
      console.error("ID Conversion Error:", idError);
      return res.status(400).json({
        success: false,
        message: "Invalid vendor IDs provided",
      });
    }

    // Find vendors
    const vendors = await Freelancer.find({ _id: { $in: vendorIds } });

    if (!vendors || vendors.length === 0) {
      return res.status(200).json({ 
        success: true, 
        message: "No vendors found with provided IDs.",
        totalSent: 0
      });
    }

    // Send notification to each vendor
    const notificationPromises = vendors.map((vendor) => {
      const data = {
        title: title.trim(),
        body: body.trim(),
        description: description ? description.trim() : "",
        type: type.trim(),
        role: "vendor",
        audience: "selected",
        shopID: vendor._id,
        seen: false,
      };

      // Add videoUrl only if type is Video and videoUrl is provided
      if (type === "Video" && videoUrl && videoUrl.trim().length > 0) {
        data.videoUrl = videoUrl.trim();
      }

      return Notification.create(data);
    });

    await Promise.all(notificationPromises);

    // Log in notification history
    const historyData = {
      title: title.trim(),
      body: body.trim(),
      description: description ? description.trim() : "",
      type: type.trim(),
      role: "vendor",
      audience: "selected",
      videoUrl: (type === "Video" && videoUrl && videoUrl.trim().length > 0) ? videoUrl.trim() : undefined,
      totalSent: vendors.length,
      sentToIds: vendorIds,
      createdBy: req.user?._id || null,
    };

    const history = await NotificationHistory.create(historyData);

    return res.status(200).json({
      success: true,
      message: `${vendors.length} notification(s) sent successfully.`,
      history: {
        ...history.toObject(),
        totalSent: vendors.length
      },
    });
    
  } catch (error) {
    console.error("Notification Error:", error);
    return res.status(500).json({ 
      success: false, 
      message: error.message || "Internal server error",
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

module.exports = { selectsendNotification };