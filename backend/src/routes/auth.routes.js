import { Router } from "express";
import {
    changeCurrentPassword,
    forgotPasswordRequest,
    getCurrentUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    registerUser,
    resendEmailVerification,
    resetForgotPassword,
    verifyEmail,
} from "../controllers/auth.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import {
    authLimiter,
    refreshLimiter,
} from "../middlewares/ratelimiter.middleware.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
    userChangePasswordValidator,
    userForgotPasswordValidator,
    userLoginValidator,
    userRegistrationValidator,
    userResetForgotPasswordValidator,
    verifyEmailValidator,
} from "../validators/auth.validator.js";

const router = Router();

// Public
router
    .route("/register")
    .post(authLimiter, userRegistrationValidator(), validate, registerUser);
router
    .route("/login")
    .post(authLimiter, userLoginValidator(), validate, loginUser);
router.route("/refresh").post(refreshLimiter, refreshAccessToken);
router
    .route("/verify-email/:verificationToken")
    .get(verifyEmailValidator(), validate, verifyEmail);
router
    .route("/forgot-password")
    .post(
        authLimiter,
        userForgotPasswordValidator(),
        validate,
        forgotPasswordRequest,
    );
router
    .route("/reset-password/:forgotPasswordToken")
    .post(
        authLimiter,
        userResetForgotPasswordValidator(),
        validate,
        resetForgotPassword,
    );

// Authenticated
router.route("/logout").post(verifyJWT, logoutUser);
router.route("/me").get(verifyJWT, getCurrentUser);
router
    .route("/resend-verification")
    .post(authLimiter, verifyJWT, resendEmailVerification);
router
    .route("/change-password")
    .post(
        authLimiter,
        verifyJWT,
        userChangePasswordValidator(),
        validate,
        changeCurrentPassword,
    );

export default router;
