import { Router } from "express";
import {
    loginUser,
    logoutUser,
    registerUser,
    getCurrentUser,
    refreshAccessToken,
    verifyEmail,
    resendEmailVerification,
    forgotPasswordRequest,
    resetForgotPassword,
    changeCurrentPassword,
} from "./../controllers/auth.controller.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
    userChangePasswordValidator,
    userForgotPasswordValidator,
    userLoginValidator,
    userRegistrationValidator,
    userResetForgotPasswordValidator,
} from "../validators/auth.validator.js";
import { verifyJWT } from "./../middlewares/auth.middleware.js";
import { authLimiter } from "../middlewares/ratelimiter.middleware.js";

const router = Router();

router
    .route("/register")
    .post(authLimiter, userRegistrationValidator(), validate, registerUser);

router
    .route("/login")
    .post(authLimiter, userLoginValidator(), validate, loginUser);

router.route("/refresh").post(refreshAccessToken);

router.route("/verify-email/:verificationToken").get(verifyEmail);

router
    .route("/reset-password/:forgotPasswordToken")
    .post(userResetForgotPasswordValidator(), validate, resetForgotPassword);

router
    .route("/forgot-password")
    .post(
        authLimiter,
        userForgotPasswordValidator(),
        validate,
        forgotPasswordRequest,
    );

//Protected Routes
router.route("/logout").post(verifyJWT, logoutUser);

router.route("/me").get(verifyJWT, getCurrentUser);

router.route("/resend-verification").post(authLimiter, verifyJWT, resendEmailVerification);

router
    .route("/change-password")
    .post(
        authLimiter,
        userChangePasswordValidator(),
        validate,
        verifyJWT,
        changeCurrentPassword,
    );

export default router;
