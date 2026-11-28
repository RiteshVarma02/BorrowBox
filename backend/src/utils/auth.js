import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const JWT_ALGORITHM = "HS256";

export const hashToken = (token) =>
    crypto.createHash("sha256").update(String(token)).digest("hex");

export const safeEqual = (a, b) => {
    const left = Buffer.from(String(a ?? ""));
    const right = Buffer.from(String(b ?? ""));
    return left.length === right.length && crypto.timingSafeEqual(left, right);
};

const baseCookieOptions = () => ({
    httpOnly: true,
    secure: env.isProduction || env.cookieSameSite === "none",
    sameSite: env.cookieSameSite,
    path: "/",
});

// Cookie lifetime follows the token's own `exp` claim.
const cookieOptionsFor = (token) => {
    const { exp } = jwt.decode(token);
    return { ...baseCookieOptions(), maxAge: exp * 1000 - Date.now() };
};

export const setAuthCookies = (res, { accessToken, refreshToken }) =>
    res
        .cookie("accessToken", accessToken, cookieOptionsFor(accessToken))
        .cookie("refreshToken", refreshToken, cookieOptionsFor(refreshToken));

export const clearAuthCookies = (res) =>
    res
        .clearCookie("accessToken", baseCookieOptions())
        .clearCookie("refreshToken", baseCookieOptions());
