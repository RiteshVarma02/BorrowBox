import { Router } from "express";
import { env } from "../config/env.js";
import { runReminders } from "../jobs/reminder.job.js";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { safeEqual } from "../utils/auth.js";

const router = Router();

// Called by an external scheduler (cron-job.org / GitHub Actions) so reminders
// still run on hosts that sleep when idle.
router.post(
    "/reminders",
    asyncHandler(async (req, res) => {
        if (!env.cronSecret) {
            throw new APIError(404, "Route not found");
        }
        if (!safeEqual(req.get("x-cron-secret"), env.cronSecret)) {
            throw new APIError(401, "Unauthorized");
        }

        const stats = await runReminders();
        return res
            .status(200)
            .json(new APIResponse(200, stats, "Reminder run complete"));
    }),
);

export default router;
