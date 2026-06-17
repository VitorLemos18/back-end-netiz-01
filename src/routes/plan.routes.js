const express = require("express");
const router = express.Router();
const planController = require("../controllers/plan.controller");

router.post("/", planController.createPlan);
router.get("/", planController.listPlans);
router.get("/:id", planController.getPlan);
router.put("/:id", planController.updatePlan);
router.delete("/:id", planController.deletePlan);

module.exports = router;
