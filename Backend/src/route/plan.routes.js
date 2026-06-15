const express = require('express');
const router = express.Router();
const planController = require('../controller/plan.controller.js');

router.post('/plan', planController.addPlan);
router.put('/plan/:id', planController.updatePlan);
router.get('/plan', planController.getAllPlans);
router.get('/price',planController.getPlans);
router.get("/price/:id", planController.getPlanPriceHistory);
module.exports = router;
