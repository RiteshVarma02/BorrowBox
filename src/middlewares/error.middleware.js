import { APIError } from "../utils/APIError.js";
//Need to explore this section. Written by AI
const errorHandler = (err, req, res, next) => {
    const isAPIError = err instanceof APIError;
    const statusCode = isAPIError ? err.statusCode : 500;
    const message = isAPIError ? err.message : "Internal Server Error";

    const response = {
        success: false,
        message,
        errors: isAPIError ? err.errors : [],
    };

    if (process.env.NODE_ENV === "development") {
        response.stack = err.stack;
    }

    return res.status(statusCode).json(response);
};

export { errorHandler };
