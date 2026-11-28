import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { APIError } from "./utils/APIError.js";
import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();

//Basic Configurations
app.use(helmet());
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());

//cors Configurations
app.use(
    cors({
        origin: process.env.CORS_ORIGIN?.split(",") || "http://localhost:5173",
        credentials: true,
        methods: ["GET", "PUT", "POST", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    }),
);

//Rate limiter middleware
import { APILimiter } from "./middlewares/ratelimiter.middleware.js";
app.use("/api", APILimiter);

//Routes
import healthCheckRouter from "./routes/healthcheck.router.js";
import authRouter from "./routes/auth.routes.js";
import contactRouter from "./routes/contact.routes.js";
import transactionRouter from "./routes/transaction.routes.js";
import dashboardRouter from "./routes/dashboard.routes.js";

app.use("/api/v1/healthcheck", healthCheckRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/dashboard", dashboardRouter);
app.use("/api/v1/contacts", contactRouter);
app.use("/api/v1/transactions", transactionRouter);

app.get("/", (req, res) => {
    res.send("This is a response from the app file!");
});

app.use((req, res, next) => {
    next(new APIError(404, "Route not found"));
});

app.use(errorHandler);

export default app;
