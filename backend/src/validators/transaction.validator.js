import { body, param, query } from "express-validator";
import {
    availableAssetTypes,
    availableTransactionTypes,
    availableTransactionStatus,
    AssetTypes,
} from "../constants/constants.js";

const transactionIdParamValidator = () => [
    param("transactionId").isMongoId().withMessage("Invalid transaction id"),
];

const createTransactionValidator = () => [
    body("contactId").isMongoId().withMessage("Valid contactId is required"),
    body("type")
        .isIn(availableTransactionTypes)
        .withMessage("Invalid transaction type"),
    body("assetType")
        .isIn(availableAssetTypes)
        .withMessage("Invalid asset type"),

    body("item.name")
        .if(body("assetType").equals(AssetTypes.ITEM))
        .trim()
        .notEmpty()
        .withMessage("Item name is required"),
    body("item.description").trim().optional().isString(),

    body("amount")
        .if(body("assetType").equals(AssetTypes.MONEY))
        .isFloat({ gt: 0 })
        .withMessage("Amount must be greater than 0"),
    body("currency").optional().isString().trim(),

    body("transactionDate").optional().isISO8601().withMessage("Invalid date"),
    body("dueDate").optional().isISO8601().withMessage("Invalid due date"),
    body("notes").optional().isString(),
];

const updateTransactionValidator = () => [
    ...transactionIdParamValidator(),
    body("contactId").optional().isMongoId(),
    body("item.name")
        .optional()
        .trim()
        .notEmpty()
        .withMessage("Item name cannot be empty"),
    body("item.description").optional().trim().isString(),
    body("amount")
        .optional()
        .isFloat({ gt: 0 })
        .withMessage("Amount must be greater than 0"),
    body("currency").optional().isString().trim(),
    body("dueDate").optional().isISO8601().withMessage("Invalid due date"),
    body("notes").optional().isString().trim(),
];

const listTransactionsValidator = () => [
    query("page").optional().isInt({ min: 1 }).toInt(),
    query("limit").optional().isInt({ min: 1, max: 50 }).toInt(),
    query("status").optional().isIn(availableTransactionStatus),
    query("type").optional().isIn(availableTransactionTypes),
    query("assetType").optional().isIn(availableAssetTypes),
    query("contactId").optional().isMongoId(),
    query("overdue").optional().isBoolean().toBoolean(),
    query("search").optional().isString().trim(),
];

export {
    transactionIdParamValidator,
    createTransactionValidator,
    updateTransactionValidator,
    listTransactionsValidator,
};
