const express = require("express");
const router = express.Router();
const {  upgradePlan, getAllFreelancersWithPlans } = require("../controller/subscriptionController");
const verifyJWT = require("../middleware/freelancer.middleware.js");



router.post("/upgrade",verifyJWT  ,upgradePlan);

router.get("/freelancers/plans", getAllFreelancersWithPlans);

module.exports = router;
