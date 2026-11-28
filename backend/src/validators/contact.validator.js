import { body, param } from "express-validator";

const contactFields = (nameRequired) => [
    (nameRequired ? body("name") : body("name").optional())
        .isString()
        .trim()
        .notEmpty()
        .withMessage("Name is required")
        .isLength({ max: 100 })
        .withMessage("Name is too long"),
    body("email")
        .optional({ values: "falsy" })
        .isString()
        .trim()
        .isEmail()
        .withMessage("Email is invalid")
        .toLowerCase(),
    body("phone")
        .optional({ values: "falsy" })
        .isString()
        .trim()
        .isMobilePhone("any")
        .withMessage("Phone is invalid"),
    body("notes")
        .optional()
        .isString()
        .trim()
        .isLength({ max: 1000 })
        .withMessage("Notes can be at most 1000 characters"),
];

export const contactIdParamValidator = () => [
    param("contactId").isMongoId().withMessage("Invalid contact id"),
];

export const createContactValidator = () => contactFields(true);

export const updateContactValidator = () => [
    ...contactIdParamValidator(),
    ...contactFields(false),
];
