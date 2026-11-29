import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { env } from "./config/env.js";
import { APIError } from "./utils/APIError.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { apiLimiter } from "./middlewares/ratelimiter.middleware.js";

import healthCheckRouter from "./routes/healthcheck.router.js";
import authRouter from "./routes/auth.routes.js";
import contactRouter from "./routes/contact.routes.js";
import transactionRouter from "./routes/transaction.routes.js";
import dashboardRouter from "./routes/dashboard.routes.js";
import jobsRouter from "./routes/jobs.routes.js";

const app = express();

// Number of reverse proxies in front of the app (Render = 1, Vercel rewrite + Render = 2).
app.set("trust proxy", env.trustProxy);
app.disable("x-powered-by");

app.use(helmet());
app.use(
    cors({
        origin: env.corsOrigins,
        credentials: true,
        methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    }),
);
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: false, limit: "16kb" }));
app.use(cookieParser());

app.use("/api/v1/healthcheck", healthCheckRouter);
// Temporary diagnostic for choosing TRUST_PROXY. Keep it off normally.
if (env.logClientIp) {
    app.use("/api", (req, res, next) => {
        console.log("client-ip", {
            ip: req.ip,
            forwardedFor: req.get("x-forwarded-for"),
        });
        next();
    });
}
app.use("/api", apiLimiter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/dashboard", dashboardRouter);
app.use("/api/v1/contacts", contactRouter);
app.use("/api/v1/transactions", transactionRouter);
app.use("/api/v1/jobs", jobsRouter);

app.use((req, res, next) => {
    next(new APIError(404, "Route not found"));
});

app.use(errorHandler);

export default app;
