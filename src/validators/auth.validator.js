import { body } from "express-validator";

const userRegistrationValidator = () => {
    return [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email is required!")
            .isEmail()
            .withMessage("Email is invalid!"),
        body("fullName").trim().notEmpty().withMessage("Name is required!"),
        body("password")
            .trim()
            .notEmpty()
            .withMessage("Password is required!")
            .isLength({ min: 8 })
            .withMessage("Password should be atleast 8 characters long!"),
    ];
};

const userLoginValidator = () => {
    return [
        body("email")
            .trim()
            .notEmpty()
            .isEmail()
            .withMessage("Email is invalid!"),
        body("password").notEmpty().withMessage("Password is required"),
    ];
};

const userChangePasswordValidator = () => {
    return [
        body("oldPassword").notEmpty().withMessage("Old Password is required"),
        body("newPassword").notEmpty().withMessage("New Password is required"),
    ];
};

const userForgotPasswordValidator = () => {
    return [
        body("email")
            .notEmpty()
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Email is invalid"),
    ];
};

const userResetForgotPasswordValidator = () => {
    return [body("newPassword").notEmpty().withMessage("Password is required")];
};

export {
    userRegistrationValidator,
    userLoginValidator,
    userChangePasswordValidator,
    userForgotPasswordValidator,
    userResetForgotPasswordValidator,
};
