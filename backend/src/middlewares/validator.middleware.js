import { validationResult } from "express-validator";
import { APIError } from "../utils/APIError.js";

export const validate = (req, res, next) => {
    const result = validationResult(req);
    if (result.isEmpty()) return next();

    const errors = result
        .array({ onlyFirstError: true })
        .map((err) => ({ [err.path]: err.msg }));

    throw new APIError(422, "Received Data is not valid!", errors);
};
