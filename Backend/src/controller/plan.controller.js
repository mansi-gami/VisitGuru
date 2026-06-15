const Plan = require('../model/plan.model');

// Add New Plan
exports.addPlan = async (req, res) => {
  try {
    const { name, days, addsFree, staff, accountAccess, ownWebsite, price, discountPercentage } = req.body;

    // Check if plan already exists
    const existingPlan = await Plan.findOne({ name });
    if (existingPlan) {
      return res.status(400).json({ success: false, message: 'Plan already exists' });
    }

    // Calculate discount and discounted price
    const discountAmount = Math.round((price * discountPercentage) / 100);
    const discountedPrice = price - discountAmount;

    // Create new plan
    const newPlan = await Plan.create({
      name,
      days,
      addsFree,
      staff,
      accountAccess,
      ownWebsite,
      price,
      discountPercentage,
      discountedPrice
    });

    res.status(201).json({
      success: true,
      message: 'Plan added successfully',
      data: {
        ...newPlan._doc,
        discountAmount
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding plan',
      error: error.message
    });
  }
};

// Update Plan
exports.updatePlan = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      days,
      addsFree,
      staff,
      accountAccess,
      ownWebsite,
      price,
      discountPercentage
    } = req.body;

    // Validate price and discountPercentage
    const parsedPrice = Number(price);
    const parsedDiscount = Number(discountPercentage);

    if (isNaN(parsedPrice) || isNaN(parsedDiscount)) {
      return res.status(400).json({
        success: false,
        message: "Invalid 'price' or 'discountPercentage'. Must be numbers."
      });
    }

    // Calculate discounted price
    const discountAmount = Math.round((parsedPrice * parsedDiscount) / 100);
    const discountedPrice = parsedPrice - discountAmount;

    const updatedPlan = await Plan.findByIdAndUpdate(
      id,
      {
        name,
        days,
        addsFree,
        staff,
        accountAccess,
        ownWebsite,
        price: parsedPrice,
        discountPercentage: parsedDiscount,
        discountedPrice
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedPlan) {
      return res.status(404).json({
        success: false,
        message: 'Plan not found with the given ID'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Plan updated successfully',
      data: {
        ...updatedPlan._doc,
        discountAmount
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating plan',
      error: error.message
    });
  }
};

// Get All Plans
exports.getAllPlans = async (req, res) => {
  try {
    const plans = await Plan.find();

    // Define fixed order
    const order = ["Free", "Silver", "Gold", "Platinum"];

    // Sort plans according to the order array
    const sortedPlans = plans.sort((a, b) => {
      const indexA = order.indexOf(a.name);
      const indexB = order.indexOf(b.name);
      return indexA - indexB;
    });

    res.json({ success: true, data: sortedPlans });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching plans",
      error: error.message,
    });
  }
};


exports.getPlans = async (req, res) => {
  try {
    const { name } = req.query;

    let filter = {};
    if (name && name !== "All") {
      filter.name = name;
    }

    const plans = await Plan.find(filter).select("name price discountedPrice");

    res.status(200).json({
      success: true,
      data: plans
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching plans",
      error: error.message
    });
  }
};

// ✅ Get full price history of a plan
exports.getPlanPriceHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const plan = await Plan.findById(id).select("name price priceHistory");

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: "Plan not found with given ID"
      });
    }

    // 🟢 Build an array including both old and new prices
    const priceList = [];

    // 1️⃣ Add all historical price changes
    if (plan.priceHistory && plan.priceHistory.length > 0) {
      plan.priceHistory.forEach(entry => {
        priceList.push({
          oldPrice: entry.oldPrice,
          newPrice: entry.newPrice,
          changedAt: entry.changedAt
        });
      });
    }

    // 2️⃣ Add the current (latest) price info
    if (priceList.length === 0 || priceList[priceList.length - 1].newPrice !== plan.price) {
      priceList.push({
        oldPrice: priceList.length > 0 ? priceList[priceList.length - 1].newPrice : plan.price,
        newPrice: plan.price,
        changedAt: new Date()
      });
    }

    // 🟢 Prepare response
    res.status(200).json({
      success: true,
      data: {
        planId: plan._id,
        name: plan.name,
        currentPrice: plan.price,
        priceHistory: priceList // includes old + new + timestamp
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching plan price history",
      error: error.message
    });
  }
};
