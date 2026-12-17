//Servidor

import "dotenv/config";
import express from "express";
import { loginRouter } from "./routes/loginRoutes.js";
import { productRouter } from "./routes/productRoutes.js";
import { productImageRouter } from "./routes/productImageS3Routes.js";
import { billingRouter } from "./routes/billingRoutes.js";
import { supplierRouter } from "./routes/supplierRoutes.js";
import { customerRouter } from "./routes/customerRoutes.js";
import { purchaseRouter } from "./routes/purchaseRoutes.js";
import { saleRouter } from "./routes/saleRoutes.js";
import {
  paymentRouter,
  paymentWebhookRouter,
} from "./routes/paymentsRoutes.js";
import { dashboardRouter } from "./routes/dashboardRoutes.js";
import { reportsRouter } from "./routes/reportsRoutes.js";
import { deliveryRouter } from "./routes/deliveryRoutes.js";
import { tableRouter } from "./routes/tableRoutes.js";
import { comandaRouter } from "./routes/comandaRoutes.js";
import { authMiddleware } from "./middlewares/authMiddleware.js";
import { errorHandler } from "./middlewares/errorMiddleware.js";
import { initMonthlyBillingJob } from "./jobs/monthlyBilling.job.js";
import swaggerUi from "swagger-ui-express";
import { openApiDocument } from "./docs/swagger.js";
import {
  assertProductionConfiguration,
  configureServer,
  loginRateLimiter,
  requestSecurityMiddleware,
} from "./infrastructure/server.config.js";
import { prisma } from "./database/prisma.js";

const app = express();

assertProductionConfiguration();
configureServer(app);
app.use(requestSecurityMiddleware);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));
app.get("/health/live", (_req, res) => {
  res.status(200).json({ status: "ok" });
});
app.get("/health/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: "ready" });
  } catch {
    console.error("Database readiness check failed.");
    res.status(503).json({ status: "unavailable" });
  }
});

// ---------------------------------
app.use("/login", loginRateLimiter, loginRouter);
app.use("/products", authMiddleware, productRouter);
app.use("/products", authMiddleware, productImageRouter);
app.use("/customer", authMiddleware, customerRouter);
app.use("/supplier", authMiddleware, supplierRouter);
app.use("/purchase", authMiddleware, purchaseRouter);
app.use("/sale", authMiddleware, saleRouter);
app.use("/payments/webhook", paymentWebhookRouter);
app.use("/payments", authMiddleware, paymentRouter);
app.use("/dashboard", authMiddleware, dashboardRouter);
app.use("/reports", authMiddleware, reportsRouter);
app.use("/delivery", authMiddleware, deliveryRouter);
app.use("/tables", authMiddleware, tableRouter);
app.use("/comandas", authMiddleware, comandaRouter);
app.use("/apiBilling", authMiddleware, billingRouter);

// Middleware de erro
app.use(errorHandler);

// Evita iniciar a mesma tarefa agendada em todas as réplicas do backend.
if (process.env.ENABLE_MONTHLY_BILLING_JOB !== "false") {
  initMonthlyBillingJob();
}

// ---------------------------------
const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
