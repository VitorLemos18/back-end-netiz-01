const express = require("express");
const router = express.Router();
const leadController = require("../controllers/lead.controller");

router.post("/", leadController.createLead);
router.get("/", leadController.listLeads);
router.get("/:id", leadController.getLead);
router.patch("/:id/status", leadController.updateStatus);

module.exports = router;
