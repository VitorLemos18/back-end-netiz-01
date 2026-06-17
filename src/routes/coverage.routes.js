const express = require("express");
const multer = require("multer");
const coverageController = require("../controllers/coverage.controller");

const upload = multer({ dest: "uploads/" });
const router = express.Router();

router.post("/import", upload.single("file"), coverageController.importCoverage);
router.post("/check", coverageController.checkCoverage);
router.post("/check-address", coverageController.checkAddressCoverage);
router.get("/", coverageController.listCoverages);

module.exports = router;
