const express = require("express");
const router = express.Router();
const cepController = require("../controllers/cep.controller");

router.get("/:cep", cepController.lookupCep);

module.exports = router;
