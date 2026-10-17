import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
const app = express();

//Basic Configurations
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());

//cors Configurations
app.use(
    cors({
        origin: process.env.CORS_ORIGIN?.split(",") || "https://localhost:5713",
        credentials: true,
        methods: ["GET", "PUT", "POST", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    }),
);

//Routes
import healthCheckRouter from "./routes/healthcheck.router.js";
import authRouter from "./routes/auth.routes.js";

app.use("/api/v1/healthcheck", healthCheckRouter);
app.use("/api/v1/auth", authRouter);

app.get("/", (req, res) => {
    res.send("This is a response from the app file!");
});

export default app;
