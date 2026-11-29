import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const TOO_MANY_ATTEMPTS =
    "Too many attempts. Please try again after 15 minutes.";

const limiter = (max, message, options = {}) =>
    rateLimit({
        windowMs: FIFTEEN_MINUTES,
        limit: max,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: { success: false, message, errors: [] },
        ...options,
    });

// Behind Vercel and Render, req.ip can be a shared or changing proxy address,
// so auth limits are keyed by the account being acted on where possible.
const byEmail = (req) => {
    const email = req.body?.email;
    return typeof email === "string" && email.trim()
        ? `email:${email.trim().toLowerCase()}`
        : ipKeyGenerator(req.ip);
};

// Must run after verifyJWT
const byUser = (req) =>
    req.user ? `user:${req.user._id}` : ipKeyGenerator(req.ip);

export const apiLimiter = limiter(300, "Too many requests. Please slow down.");

// Only failed logins count towards the limit
export const loginLimiter = limiter(10, TOO_MANY_ATTEMPTS, {
    keyGenerator: byEmail,
    skipSuccessfulRequests: true,
});

// Register and forgot-password: each call can send an email
export const emailLimiter = limiter(10, TOO_MANY_ATTEMPTS, {
    keyGenerator: byEmail,
});

export const accountLimiter = limiter(10, TOO_MANY_ATTEMPTS, {
    keyGenerator: byUser,
});

// Reset-password has no email or session, so it stays IP based
export const resetLimiter = limiter(10, TOO_MANY_ATTEMPTS);

export const refreshLimiter = limiter(
    60,
    "Too many session refreshes. Please try again later.",
);
