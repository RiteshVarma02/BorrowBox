import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./db/index.js";
import { startReminderJob } from "./jobs/reminder.job.js";

dotenv.config({
    path: "./.env",
});

const port = process.env.PORT || 3000;

connectDB()
    .then(() => {
        app.listen(port, () => {
            console.log(
                `The app is running and listenning on http://localhost:${port}`,
            );
        });
        startReminderJob();
    })
    .catch((err) => {
        console.log("MongoDB connection Error");
        console.log(err);
        process.exit(1);
    });
