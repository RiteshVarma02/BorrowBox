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
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Email is invalid!"),
        body("password").notEmpty().withMessage("Password is required"),
    ];
};
export { userRegistrationValidator,userLoginValidator };
