const Subscription = require("../model/Subscription");
const moment = require("moment");
const {Freelancer} = require("../model/freelancer.model");
const Vendorassign = require('../model/vendorassign.model');
const {Bookservice}= require('../model/bookservice.model');   
const plans = {
  SilverFree: {
    name: "SilverFree",
    days: 14,
    adsFree: true,
    staff: "Unlimited",
    accountAccess: true,
    ownWebsite: true,
    price: 0
  },
  Free: {
    name: "Free",
    days: 365,
    adsFree: false,
    staff: 1,
    accountAccess: false,
    ownWebsite: false,
    price: 0
  },
  Silver: {
    name: "Silver",
    days: 30,
    adsFree: true,
    staff: "Unlimited",
    accountAccess: true, 
    ownWebsite: true,
    price: 149
  },
  Gold: {
    name: "Gold",
    days: 90,
    adsFree: true,
    staff: "Unlimited",
    accountAccess: true,
    ownWebsite: true,
    price: 375
  },
  Platinum: {
    name: "Platinum",
    days: 180,
    adsFree: true,
    staff: "Unlimited",
    accountAccess: true,
    ownWebsite: true,
    price: 600,
    originalPrice: 1499,
    discount: 60
  }
};


exports.upgradePlan = async (req, res) => {
  try {
    const userId = req.user._id;
    const { planName } = req.body;

    if (!planName) {
      return res.status(400).json({
        success: false,
        message: "planName is required",
      });
    }

    const selectedPlanKey = Object.keys(plans).find(
      (key) => key.toLowerCase() === planName.toLowerCase()
    );

    if (!selectedPlanKey) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan name",
      });
    }

    const newPlan = plans[selectedPlanKey];
    const today = moment().startOf("day");

    // 🔹 Find plan document
    const planDoc = await Plan.findOne({ name: selectedPlanKey });

    if (!planDoc) {
      return res.status(404).json({
        success: false,
        message: "Plan not found in database",
      });
    }

    // 🔹 If plan is verified → create or update snapshot in priceHistory
    if (planDoc.status === "verified") {
      const currentPrice = planDoc.price;
      const newPrice = newPlan.price;

      // Add price snapshot if changed
      if (!planDoc.priceHistory) planDoc.priceHistory = [];

      const alreadyExists = planDoc.priceHistory.some(
        (entry) => entry.price === currentPrice
      );

      if (!alreadyExists) {
        planDoc.priceHistory.push({
          _id: uuidv4(),
          price: currentPrice,
          updatedAt: new Date(),
        });
      }

      // If price changed → push new entry
      if (currentPrice !== newPrice) {
        planDoc.priceHistory.push({
          _id: uuidv4(),
          price: newPrice,
          updatedAt: new Date(),
        });
        planDoc.price = newPrice;
      }

      await planDoc.save();
    }

    // 🔹 Check active subscription
    const activeSub = await Subscription.findOne({
      userId,
      isActive: true,
      planName: { $ne: "SilverFree" },
    });

    let remainingDays = 0;
    if (activeSub?.startDate && plans[activeSub.planName]) {
      const oldPlan = plans[activeSub.planName];
      const expiryDate = moment(activeSub.startDate)
        .add(oldPlan.days, "days")
        .startOf("day");
      remainingDays = Math.max(expiryDate.diff(today, "days"), 0);
    }

    // ✅ Handle remaining days logic
    if (remainingDays > 0) {
      const queuedStartDate = moment(today).add(remainingDays, "days").toDate();
      const queuedExpiryDate = moment(queuedStartDate)
        .add(newPlan.days, "days")
        .toDate();

      await Subscription.create({
        userId,
        planName: selectedPlanKey,
        startDate: queuedStartDate,
        expiryDate: queuedExpiryDate,
        isActive: false,
        planPrice: planDoc.price, // snapshot price
      });

      return res.status(200).json({
        success: true,
        message: `Your ${selectedPlanKey} plan is queued after current plan ends.`,
        plan: {
          currentPlan: activeSub.planName,
          currentDaysLeft: remainingDays,
          queuedPlan: selectedPlanKey,
          queuedStartDate,
          queuedExpiryDate,
          snapshotPrice: planDoc.price,
          priceHistory: planDoc.priceHistory,
        },
      });
    }

    // 🔹 Deactivate previous plan and create new one
    await Subscription.updateMany(
      { userId, isActive: true, planName: { $ne: "SilverFree" } },
      { isActive: false }
    );

    const startDate = today.toDate();
    const expiryDate = moment(startDate).add(newPlan.days, "days").toDate();

    const newSub = await Subscription.create({
      userId,
      planName: selectedPlanKey,
      startDate,
      expiryDate,
      isActive: true,
      planPrice: planDoc.price, // snapshot price stored here
    });

    await Freelancer.findByIdAndUpdate(userId, {
      planId: selectedPlanKey,
      planStart: startDate,
      planEnd: expiryDate,
    });

    // ✅ Prepare response snapshot like `completedList`
    const snapshot = {
      planName: planDoc.name,
      currentPrice: planDoc.price,
      priceHistory: planDoc.priceHistory.map((p) => ({
        price: p.price,
        updatedAt: p.updatedAt,
      })),
    };

    return res.status(200).json({
      success: true,
      message: `Plan upgraded to ${selectedPlanKey}.`,
      plan: {
        name: selectedPlanKey,
        startDate,
        expiryDate,
        daysLeft: newPlan.days,
        subDays: newPlan.days,
        snapshot,
      },
    });
  } catch (err) {
    console.error("Upgrade Plan Error:", err);
    return res.status(500).json({
      success: false,
      message: "Upgrade failed",
      error: err.message,
    });
  }
};

const {Employee} = require("../model/employee.model");

exports.getAllFreelancersWithPlans = async (req, res) => {
  try {
    const today = moment().startOf("day");

    const freelancers = await Freelancer.aggregate([
      {
        $lookup: {
          from: "categories",
          localField: "category",
          foreignField: "_id",
          as: "categoryData",
        },
      },
      {
        $lookup: {
          from: "cities",
          localField: "city",
          foreignField: "_id",
          as: "cityData",
        },
      },
      {
        $lookup: {
          from: "bookservices",
          localField: "_id",
          foreignField: "shopID",
          as: "tasks",
        },
      },
      {
        $lookup: {
          from: "invoices",
          localField: "_id",
          foreignField: "shopID",
          as: "invoices",
        },
      },
      {
        $lookup: {
          from: "employees",
          localField: "_id",
          foreignField: "shopName",
          as: "employeeData",
        },
      },
      {
        $lookup: {
          from: "subscriptions",
          localField: "_id",
          foreignField: "userId",
          as: "subscriptionData",
        },
      },
      {
        $addFields: {
          totalTask: { $size: "$tasks" },
          completedTask: {
            $size: {
              $filter: {
                input: "$tasks",
                as: "task",
                cond: { $eq: ["$$task.status", "Completed"] },
              },
            },
          },
          totalEarning: {
            $sum: {
              $map: {
                input: {
                  $filter: {
                    input: "$invoices",
                    as: "inv",
                    cond: {
                      $in: [
                        "$$inv.bookID",
                        {
                          $map: {
                            input: {
                              $filter: {
                                input: "$tasks",
                                as: "t",
                                cond: { $eq: ["$$t.status", "Completed"] },
                              },
                            },
                            as: "ct",
                            in: "$$ct._id",
                          },
                        },
                      ],
                    },
                  },
                },
                as: "filteredInvoice",
                in: { $ifNull: ["$$filteredInvoice.amount", 0] },
              },
            },
          },
          registeredAs: {
            $cond: { if: "$isVendor", then: "Vendor", else: "Freelancer" },
          },
          lastName: { $concat: ["$lastName", " (.V)"] },
          totalEmployee: { $size: "$employeeData" },
          employeeNames: {
            $map: {
              input: "$employeeData",
              as: "emp",
              in: {
                $concat: [
                  { $ifNull: ["$$emp.firstName", ""] },
                  " ",
                  { $ifNull: ["$$emp.lastName", ""] },
                ],
              },
            },
          },
        },
      },
      {
        $setWindowFields: {
          sortBy: { createdAt: 1 },
          output: {
            vendorID: { $documentNumber: {} },
          },
        },
      },
      {
        $project: {
          _id: 1,
          vendorID: 1,
          firstName: 1,
          lastName: 1,
          shopName: 1,
          email: 1,
          mobile: 1,
          Emergencymobile: 1,
          createdAt: 1,
          address: 1,
          pincode: 1,
          totalTask: 1,
          completedTask: 1,
          totalEarning: 1,
          registeredAs: 1,
          totalEmployee: 1,
          employeeNames: 1,
          city: {
            $map: {
              input: "$cityData",
              as: "c",
              in: "$$c.cityName",
            },
          },
          category: {
            $map: {
              input: "$categoryData",
              as: "cat",
              in: "$$cat.categoryName",
            },
          },
          DOB: {
            $cond: [
              { $eq: [{ $type: "$DOB" }, "date"] },
              { $dateToString: { format: "%d-%m-%Y", date: "$DOB" } },
              null,
            ],
          },
          planId: 1,
          planStart: 1,
          planEnd: 1,
          subscriptionData: 1,
        },
      },
    ]);

    const finalData = await Promise.all(
      freelancers.map(async (f) => {
        const userId = f._id;

        // Silver Plan
        let silverPlan = null;
        if (f.planId === "SilverFree") {
          const silverStart = moment(f.planStart).startOf("day");
          const silverExpiry = moment(f.planEnd).startOf("day");
          const silverDaysLeft = Math.max(silverExpiry.diff(today, "days"), 0);
          silverPlan = {
            name: "SilverFree",
            startDate: silverStart.toDate(),
            expiryDate: silverExpiry.toDate(),
            daysLeft: silverDaysLeft,
            subDays: plans.SilverFree.days,
          };
        }

        // Upgraded Plan (from active subscription)
        let upgradedPlan = null;
        const activeSub = f.subscriptionData.find(
          (sub) => sub.isActive && plans[sub.planName]
        );

        if (activeSub) {
          const subStart = moment(activeSub.startDate).startOf("day");
          const subExpiry = moment(subStart).add(plans[activeSub.planName].days, "days");
          const subDaysLeft = Math.max(subExpiry.diff(today, "days"), 0);
          upgradedPlan = {
            name: activeSub.planName,
            startDate: subStart.toDate(),
            expiryDate: subExpiry.toDate(),
            daysLeft: subDaysLeft,
            subDays: plans[activeSub.planName].days,
          };
        }

        // Total active days
        const totalDays = (silverPlan?.daysLeft || 0) + (upgradedPlan?.daysLeft || 0);

        // Total services completed
        const completedVendorassigns = await Vendorassign.find({
          empId: userId,
          status: "Completed",
        }).lean();
        const bookingIds = completedVendorassigns.map((v) => v.bookingId);
        const completedBookservices = await Bookservice.find({
          _id: { $in: bookingIds },
          status: "Completed",
        }).lean();

        let totalServicesCompleted = 0;
        completedBookservices.forEach((b) => {
          if (Array.isArray(b.serviceID)) {
            b.serviceID.forEach((s) => {
              totalServicesCompleted += Number(s.quantity || 1);
            });
          }
        });

        // ✅ Plan verification status logic for all active plans
        let planStatus = "Pending"; // default

        const activePlans = ["Gold", "Silver", "SilverFree", "Platinum"];
        const hasAnyActivePlan = f.subscriptionData.some(
          (sub) => sub.isActive && activePlans.includes(sub.planName)
        );

        if (hasAnyActivePlan) {
          planStatus = "Verified";
        }

        return {
          ...f,
          silverPlan,
          upgradedPlan,
          totalDays,
          totalServicesCompleted,
          planStatus, // 👈 included here
        };
      })
    );

    return res.status(200).json({
      success: true,
      message: "Freelancer data with plan details fetched successfully.",
      data: finalData,
    });
  } catch (error) {
    console.error("getAllFreelancersWithPlans error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};
