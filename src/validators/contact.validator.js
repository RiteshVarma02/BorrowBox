import { body, param } from "express-validator";

const contactIdParamValidator = () => [
    param("contactId").isMongoId().withMessage("Invalid contact id"),
];

const createContactValidator = () => {
    return [
        body("name").trim().notEmpty().withMessage("Name is required"),
        body("email")
            .trim()
            .optional()
            .isEmail()
            .withMessage("Email is invalid"),
        body("phone")
            .trim()
            .optional()
            .isMobilePhone()
            .withMessage("Phone is invalid"),
        body("notes").trim().optional(),
    ];
};

const updateContactValidator = () => {
    return [
        param("contactId").isMongoId().withMessage("Invalid contact id"),
        body("name")
            .trim()
            .optional()
            .notEmpty()
            .withMessage("Name is required"),
        body("email")
            .trim()
            .optional()
            .isEmail()
            .withMessage("Email is invalid"),
        body("phone")
            .trim()
            .optional()
            .isMobilePhone()
            .withMessage("Phone is invalid"),
        body("notes").trim().optional(),
    ];
};

export {
    contactIdParamValidator,
    createContactValidator,
    updateContactValidator,
};
