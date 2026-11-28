import { body, param } from "express-validator";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72; // bcrypt ignores bytes beyond 72

const email = () =>
    body("email")
        .isString()
        .withMessage("Email is required")
        .trim()
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Email is invalid")
        .toLowerCase();

const newPassword = (field) =>
    body(field)
        .isString()
        .withMessage("Password is required")
        .isLength({ min: MIN_PASSWORD_LENGTH, max: MAX_PASSWORD_LENGTH })
        .withMessage(
            `Password must be ${MIN_PASSWORD_LENGTH}-${MAX_PASSWORD_LENGTH} characters long`,
        );

const tokenParam = (field) =>
    param(field)
        .isHexadecimal()
        .isLength({ min: 40, max: 64 })
        .withMessage("Link is invalid");

export const userRegistrationValidator = () => [
    email(),
    body("fullName")
        .isString()
        .trim()
        .notEmpty()
        .withMessage("Name is required")
        .isLength({ max: 100 })
        .withMessage("Name is too long"),
    newPassword("password"),
];

export const userLoginValidator = () => [
    email(),
    body("password").isString().notEmpty().withMessage("Password is required"),
];

export const userChangePasswordValidator = () => [
    body("oldPassword")
        .isString()
        .notEmpty()
        .withMessage("Current password is required"),
    newPassword("newPassword"),
];

export const userForgotPasswordValidator = () => [email()];

export const userResetForgotPasswordValidator = () => [
    tokenParam("forgotPasswordToken"),
    newPassword("newPassword"),
];

export const verifyEmailValidator = () => [tokenParam("verificationToken")];
