import rateLimit from "express-rate-limit";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

const limiter = (max, message) =>
    rateLimit({
        windowMs: FIFTEEN_MINUTES,
        limit: max,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: { success: false, message, errors: [] },
    });

export const apiLimiter = limiter(300, "Too many requests. Please slow down.");

export const authLimiter = limiter(
    10,
    "Too many attempts. Please try again after 15 minutes.",
);

export const refreshLimiter = limiter(
    60,
    "Too many session refreshes. Please try again later.",
);
