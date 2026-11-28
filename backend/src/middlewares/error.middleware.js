import mongoose from "mongoose";
import { env } from "../config/env.js";
import { APIError } from "../utils/APIError.js";

const normalizeError = (err) => {
    if (err instanceof APIError) return err;

    if (err instanceof mongoose.Error.CastError) {
        return new APIError(400, `Invalid value for ${err.path}`);
    }
    if (err instanceof mongoose.Error.ValidationError) {
        const errors = Object.values(err.errors).map((e) => ({
            [e.path]: e.message,
        }));
        return new APIError(422, "Received Data is not valid!", errors);
    }
    if (err?.code === 11000) {
        return new APIError(409, "A record with these details already exists");
    }
    if (err?.type === "entity.parse.failed") {
        return new APIError(400, "Malformed JSON body");
    }
    if (err?.type === "entity.too.large") {
        return new APIError(413, "Request body is too large");
    }
    return null;
};

export const errorHandler = (err, req, res, next) => {
    const apiError = normalizeError(err);

    if (!apiError) {
        console.error(`[${req.method} ${req.originalUrl}]`, err);
    }

    const statusCode = apiError?.statusCode ?? 500;
    const response = {
        success: false,
        message: apiError?.message ?? "Internal Server Error",
        errors: apiError?.errors ?? [],
    };

    if (!env.isProduction && err?.stack) {
        response.stack = err.stack;
    }

    res.status(statusCode).json(response);
};
