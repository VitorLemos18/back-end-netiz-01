const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const coverageRoutes = require("./routes/coverage.routes");
const customerRoutes = require("./routes/customer.routes");
const addressRoutes = require("./routes/address.routes");
const planRoutes = require("./routes/plan.routes");
const schedulingRoutes = require("./routes/scheduling.routes");
const leadRoutes = require("./routes/lead.routes");
const cepRoutes = require("./routes/cep.routes");

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/coverage", coverageRoutes);
app.use("/addresses", addressRoutes);
app.use("/customers", customerRoutes);
app.use("/plans", planRoutes);
app.use("/schedulings", schedulingRoutes);
app.use("/leads", leadRoutes);
app.use("/cep", cepRoutes);

app.get("/health", (req, res) => {
  return res.status(200).json({
    status: "ok",
    message: "API Netiz rodando"
  });
});

module.exports = app;