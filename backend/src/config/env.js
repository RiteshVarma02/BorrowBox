import dotenv from "dotenv";

// Must be imported before anything that reads configuration.
dotenv.config({ quiet: true });

const required = [
    "MONGO_URI",
    "ACCESS_TOKEN_SECRET",
    "REFRESH_TOKEN_SECRET",
    "CLIENT_URL",
];

const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
    console.error(
        `Missing required environment variables: ${missing.join(", ")}`,
    );
    process.exit(1);
}

const isProduction = process.env.NODE_ENV === "production";

if (isProduction) {
    for (const key of ["ACCESS_TOKEN_SECRET", "REFRESH_TOKEN_SECRET"]) {
        if (process.env[key].length < 32) {
            console.error(
                `${key} must be at least 32 characters in production`,
            );
            process.exit(1);
        }
    }
}

const list = (value = "") =>
    value
        .split(",")
        .map((item) => item.trim().replace(/\/$/, ""))
        .filter(Boolean);

const clientUrl = process.env.CLIENT_URL.replace(/\/$/, "");

export const env = Object.freeze({
    nodeEnv: process.env.NODE_ENV ?? "development",
    isProduction,
    port: Number(process.env.PORT) || 3000,
    mongoUri: process.env.MONGO_URI,
    clientUrl,
    corsOrigins: list(process.env.CORS_ORIGIN).length
        ? list(process.env.CORS_ORIGIN)
        : [clientUrl],
    trustProxy: Number(process.env.TRUST_PROXY ?? 1),

    accessTokenSecret: process.env.ACCESS_TOKEN_SECRET,
    accessTokenExpiry: process.env.ACCESS_TOKEN_EXPIRY ?? "15m",
    refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET,
    refreshTokenExpiry: process.env.REFRESH_TOKEN_EXPIRY ?? "7d",
    cookieSameSite: process.env.COOKIE_SAME_SITE ?? "lax",

    smtp: {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
        from: process.env.MAIL_FROM ?? "BorrowBox <no-reply@borrowbox.app>",
    },

    enableCron: process.env.ENABLE_CRON === "true",
    cronSecret: process.env.CRON_SECRET,
});
