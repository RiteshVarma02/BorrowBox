import { APIError } from "../utils/APIError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "./../models/user.models.js";
import jwt from "jsonwebtoken";

const verifyJWT = asyncHandler(async (req, res, next) => {
    const token =
        req.cookies?.accessToken ||
        req.header("Authorization")?.replace("Bearer ", "");

    if (!token) {
        throw new APIError(401, "Unauthorized request");
    }

    try {
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        const user = await User.findById(decodedToken?._id).select(
            "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
        );
        if (!user) {
            throw new APIError(401, "Invalid access token");
        }
        if (!user.isActive) {
            throw new APIError(403, "User account is inactive");
        }
        req.user = user;
        return next();
    } catch (error) {
        if (error instanceof APIError) {
            throw error;
        }
        throw new APIError(401, "Invalid access token");
    }
});

export { verifyJWT };
