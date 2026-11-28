import { env } from "./config/env.js";
import mongoose from "mongoose";
import app from "./app.js";
import connectDB from "./db/index.js";
import { startReminderJob } from "./jobs/reminder.job.js";

await connectDB();

const server = app.listen(env.port, () => {
    console.log(`API listening on port ${env.port} (${env.nodeEnv})`);
});

if (env.enableCron) {
    startReminderJob();
}

const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
        await mongoose.connection.close();
        process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => {
    console.error("Unhandled promise rejection:", reason);
});
