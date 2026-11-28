import { body, param, query } from "express-validator";
import {
    AssetTypes,
    availableAssetTypes,
    availableTransactionStatus,
    availableTransactionTypes,
} from "../constants/constants.js";

const notes = () =>
    body("notes")
        .optional()
        .isString()
        .trim()
        .isLength({ max: 1000 })
        .withMessage("Notes can be at most 1000 characters");

const itemFields = (required) => [
    (required
        ? body("item.name").if(body("assetType").equals(AssetTypes.ITEM))
        : body("item.name").optional()
    )
        .isString()
        .trim()
        .notEmpty()
        .withMessage("Item name is required")
        .isLength({ max: 200 }),
    body("item.description")
        .optional()
        .isString()
        .trim()
        .isLength({ max: 500 }),
];

const moneyFields = (required) => [
    (required
        ? body("amount").if(body("assetType").equals(AssetTypes.MONEY))
        : body("amount").optional()
    )
        .isFloat({ gt: 0, max: 1e12 })
        .withMessage("Amount must be greater than 0")
        .toFloat(),
    body("currency")
        .optional()
        .isString()
        .trim()
        .toUpperCase()
        .isISO4217()
        .withMessage("Currency must be a 3-letter ISO code like INR"),
];

export const transactionIdParamValidator = () => [
    param("transactionId").isMongoId().withMessage("Invalid transaction id"),
];

export const createTransactionValidator = () => [
    body("contactId").isMongoId().withMessage("Valid contactId is required"),
    body("type")
        .isIn(availableTransactionTypes)
        .withMessage("Invalid transaction type"),
    body("assetType")
        .isIn(availableAssetTypes)
        .withMessage("Invalid asset type"),
    ...itemFields(true),
    ...moneyFields(true),
    body("transactionDate").optional().isISO8601().withMessage("Invalid date"),
    body("dueDate").optional().isISO8601().withMessage("Invalid due date"),
    notes(),
];

export const updateTransactionValidator = () => [
    ...transactionIdParamValidator(),
    body("contactId").optional().isMongoId().withMessage("Invalid contact id"),
    body("type")
        .optional()
        .isIn(availableTransactionTypes)
        .withMessage("Invalid transaction type"),
    body("assetType")
        .optional()
        .isIn(availableAssetTypes)
        .withMessage("Invalid asset type"),
    ...itemFields(false),
    ...moneyFields(false),
    body("dueDate").optional().isISO8601().withMessage("Invalid due date"),
    notes(),
];

export const updateTransactionStatusValidator = () => [
    ...transactionIdParamValidator(),
    body("transactionStatus")
        .isIn(availableTransactionStatus)
        .withMessage("Invalid transaction status"),
];

export const listTransactionsValidator = () => [
    query("page").optional().isInt({ min: 1, max: 10_000 }),
    query("limit").optional().isInt({ min: 1, max: 50 }),
    query("status").optional().isIn(availableTransactionStatus),
    query("type").optional().isIn(availableTransactionTypes),
    query("assetType").optional().isIn(availableAssetTypes),
    query("contactId").optional().isMongoId(),
    query("overdue").optional().isIn(["true", "false"]),
    query("search").optional().isString().isLength({ max: 100 }),
];
