const express = require("express");
const router = express.Router();
const schedulingController = require("../controllers/scheduling.controller");

router.post("/", schedulingController.createScheduling);
router.get("/", schedulingController.listSchedulings);
router.get("/slots/:date", schedulingController.getAvailableSlots);
router.get("/:id", schedulingController.getScheduling);
router.patch("/:id/status", schedulingController.updateStatus);

module.exports = router;
