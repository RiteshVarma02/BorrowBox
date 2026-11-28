import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User, USER_SAFE_FIELDS } from "../models/user.models.js";
import { APIError } from "../utils/APIError.js";
import { JWT_ALGORITHM } from "../utils/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const verifyJWT = asyncHandler(async (req, res, next) => {
    const token =
        req.cookies?.accessToken ||
        req.header("Authorization")?.replace(/^Bearer\s+/i, "");

    if (!token) {
        throw new APIError(401, "Unauthorized request");
    }

    let payload;
    try {
        payload = jwt.verify(token, env.accessTokenSecret, {
            algorithms: [JWT_ALGORITHM],
        });
    } catch {
        throw new APIError(401, "Invalid or expired access token");
    }

    const user = await User.findById(payload._id).select(USER_SAFE_FIELDS);
    if (!user) {
        throw new APIError(401, "Invalid or expired access token");
    }
    if (!user.isActive) {
        throw new APIError(403, "User account is inactive");
    }

    req.user = user;
    next();
});
