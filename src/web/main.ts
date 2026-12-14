import express from "express";
import cors from "cors";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "../docs/swagger.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { authRouter } from "../route/auth.api.js";
import { walletRouter } from "../route/wallet.api.js";
import { categoryRouter } from "../route/category.api.js";
import { transactionRouter } from "../route/transaction.api.js";
import { budgetRouter } from "../route/budget.api.js";
import { notificationRouter } from "../route/notification.api.js";
import { dashboardRouter } from "../route/dashboard.api.js";
import { savingsGoalRouter } from "../route/savings-goal.api.js";
import { reportRouter } from "../route/report.api.js";
import { errorMiddleware } from "../middleware/error.middleware.js";
import { ResponseError } from "../error/response.error.js";

export const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.get("/api-docs.json", (req, res) => {
  res.json(swaggerSpec);
});
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/health", (req, res) => {
  res.status(200).json({ status: "OK" });
});

app.use("/api/auth", authRouter);
app.use("/api/wallets", authMiddleware, walletRouter);
app.use("/api/categories", authMiddleware, categoryRouter);
app.use("/api/transactions", authMiddleware, transactionRouter);
app.use("/api/budgets", authMiddleware, budgetRouter);
app.use("/api/notifications", authMiddleware, notificationRouter);
app.use("/api/dashboard", authMiddleware, dashboardRouter);
app.use("/api/savings-goals", authMiddleware, savingsGoalRouter);
app.use("/api/reports", authMiddleware, reportRouter);

app.use((req, res, next) => {
  next(new ResponseError(404, "Route not found"));
});

app.use(errorMiddleware);
