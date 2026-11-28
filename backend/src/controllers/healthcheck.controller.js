import mongoose from "mongoose";
import { APIResponse } from "../utils/APIResponse.js";

const healthCheck = (req, res) => {
    const database =
        mongoose.connection.readyState === 1 ? "connected" : "disconnected";
    const statusCode = database === "connected" ? 200 : 503;

    res.status(statusCode).json(
        new APIResponse(
            statusCode,
            { status: "ok", database, uptime: Math.round(process.uptime()) },
            "Server is running",
        ),
    );
};

export { healthCheck };
