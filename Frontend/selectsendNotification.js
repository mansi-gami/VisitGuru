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

    // Parse selectedIds safely
    let ids = [];
    try {
      ids = typeof selectedIds === "string" ? JSON.parse(selectedIds) : selectedIds;
      if (!Array.isArray(ids)) ids = [];
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: "selectedIds must be a valid JSON array string.",
      });
    }

    // Validate required fields (videoUrl is NOT required anymore)
    const missingFields = [];
    if (!title) missingFields.push("title");
    if (!body) missingFields.push("body");
    if (!type) missingFields.push("type");
    if (!ids || !ids.length) missingFields.push("selectedIds");

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(", ")}`,
        debug: { providedFields: req.body },
      });
    }

    // Validate vendors
    const vendorIds = ids.map((id) => new mongoose.Types.ObjectId(id));
    const vendors = await Freelancer.find({ _id: { $in: vendorIds } });

    if (!vendors || !vendors.length) {
      return res.status(200).json({ success: true, message: "No vendors found with provided IDs." });
    }

    // Send notification to each vendor
    await Promise.all(
      vendors.map((vendor) => {
        const data = {
          title,
          body,
          description,
          type,
          role: "vendor",
          audience: "selected",
          shopID: vendor._id,
          seen: false,
        };

        // Add videoUrl only if type is Video and videoUrl is provided
        if (type === "Video" && videoUrl && videoUrl.length > 0) {
          data.videoUrl = videoUrl;
        }

        return Notification.create(data);
      })
    );

    // Log in notification history
    const historyData = {
      title,
      body,
      description,
      type,
      role: "vendor",
      audience: "selected",
      videoUrl: (type === "Video" && videoUrl && videoUrl.length > 0) ? videoUrl : undefined,
      totalSent: vendors.length,
      sentToIds: vendorIds,
      createdBy: req.user?._id || null,
    };

    const history = await NotificationHistory.create(historyData);

    return res.status(200).json({
      success: true,
      message: `${vendors.length} notification(s) sent successfully.`,
      history,
    });
  } catch (error) {
    console.error("Notification Error:", error);
    return res.status(500).json({ success: false, message: error.message || "Internal server error" });
  }
};