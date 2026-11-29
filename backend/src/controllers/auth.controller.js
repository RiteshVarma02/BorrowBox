import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User, USER_SAFE_FIELDS } from "../models/user.models.js";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    JWT_ALGORITHM,
    clearAuthCookies,
    hashToken,
    safeEqual,
    setAuthCookies,
} from "../utils/auth.js";
import {
    emailVerificationMailgenContent,
    forgotPasswordMailgenContent,
    sendMail,
} from "../utils/mail.js";

const INVALID_CREDENTIALS = "Invalid email or password";

// Issues a new token pair and stores only the refresh token's hash.
// Storing a new hash also revokes any previously issued refresh token.
const issueTokens = async (user) => {
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();
    user.refreshToken = hashToken(refreshToken);
    await user.save({ validateBeforeSave: false });
    return { accessToken, refreshToken };
};

const sendVerificationEmail = async (user) => {
    const { unhashedToken, hashedToken, tokenExpiry } =
        user.generateTemporaryToken();
    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;
    await user.save({ validateBeforeSave: false });

    return sendMail({
        email: user.email,
        subject: "Verify your BorrowBox email",
        mailgenContent: emailVerificationMailgenContent(
            user.fullName,
            `${env.clientUrl}/verify-email/${unhashedToken}`,
        ),
    });
};

const toSafeUser = (user) => User.findById(user._id).select(USER_SAFE_FIELDS);

const registerUser = asyncHandler(async (req, res) => {
    const { email, fullName, password } = req.body;

    if (await User.exists({ email })) {
        throw new APIError(409, "This email is already registered");
    }

    const user = await User.create({ email, fullName, password });
    const emailSent = await sendVerificationEmail(user);

    return res
        .status(201)
        .json(
            new APIResponse(
                201,
                { user: await toSafeUser(user), emailSent },
                emailSent
                    ? "Account created. Check your email to verify it."
                    : "Account created, but the verification email couldn't be sent.",
            ),
        );
});

const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    // Same message for unknown email and wrong password (no account enumeration)
    if (!user || !(await user.isPasswordCorrect(password))) {
        throw new APIError(401, INVALID_CREDENTIALS);
    }
    if (!user.isActive) {
        throw new APIError(403, "User account is inactive");
    }

    const tokens = await issueTokens(user);

    return setAuthCookies(res, tokens)
        .status(200)
        .json(
            new APIResponse(
                200,
                { user: await toSafeUser(user) },
                "Logged in successfully",
            ),
        );
});

const logoutUser = asyncHandler(async (req, res) => {
    await User.updateOne(
        { _id: req.user._id },
        { $unset: { refreshToken: 1 } },
    );
    return clearAuthCookies(res)
        .status(200)
        .json(new APIResponse(200, {}, "Logged out"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(new APIResponse(200, { user: req.user }, "Current user"));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!incomingToken || typeof incomingToken !== "string") {
        throw new APIError(401, "Unauthorized request");
    }

    let payload;
    try {
        payload = jwt.verify(incomingToken, env.refreshTokenSecret, {
            algorithms: [JWT_ALGORITHM],
        });
    } catch {
        throw new APIError(401, "Invalid or expired refresh token");
    }

    const user = await User.findById(payload._id);
    if (
        !user ||
        !user.isActive ||
        !safeEqual(user.refreshToken, hashToken(incomingToken))
    ) {
        throw new APIError(401, "Invalid or expired refresh token");
    }

    const tokens = await issueTokens(user);

    return setAuthCookies(res, tokens)
        .status(200)
        .json(new APIResponse(200, {}, "Session refreshed"));
});

const verifyEmail = asyncHandler(async (req, res) => {
    const user = await User.findOne({
        emailVerificationToken: hashToken(req.params.verificationToken),
        emailVerificationExpiry: { $gt: Date.now() },
    });

    if (!user) {
        throw new APIError(400, "Verification link is invalid or has expired");
    }

    user.emailVerificationToken = undefined;
    user.emailVerificationExpiry = undefined;
    user.isEmailVerified = true;
    await user.save({ validateBeforeSave: false });

    return res
        .status(200)
        .json(
            new APIResponse(200, { isEmailVerified: true }, "Email verified"),
        );
});

const resendEmailVerification = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    if (user.isEmailVerified) {
        throw new APIError(409, "Email is already verified");
    }

    if (!(await sendVerificationEmail(user))) {
        throw new APIError(
            502,
            "Couldn't send the email. Please try again in a few minutes.",
        );
    }

    return res
        .status(200)
        .json(new APIResponse(200, {}, "Verification email sent"));
});

const forgotPasswordRequest = asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email });

    if (user?.isActive) {
        const { unhashedToken, hashedToken, tokenExpiry } =
            user.generateTemporaryToken();
        user.forgotPasswordToken = hashedToken;
        user.forgotPasswordExpiry = tokenExpiry;
        await user.save({ validateBeforeSave: false });

        await sendMail({
            email: user.email,
            subject: "Reset your BorrowBox password",
            mailgenContent: forgotPasswordMailgenContent(
                user.fullName,
                `${env.clientUrl}/reset-password/${unhashedToken}`,
            ),
        });
    }

    // Identical response whether or not the account exists
    return res
        .status(200)
        .json(
            new APIResponse(
                200,
                {},
                "If an account exists for this email, a reset link has been sent",
            ),
        );
});

const resetForgotPassword = asyncHandler(async (req, res) => {
    const user = await User.findOne({
        forgotPasswordToken: hashToken(req.params.forgotPasswordToken),
        forgotPasswordExpiry: { $gt: Date.now() },
    });

    if (!user) {
        throw new APIError(400, "Reset link is invalid or has expired");
    }

    user.password = req.body.newPassword;
    user.forgotPasswordToken = undefined;
    user.forgotPasswordExpiry = undefined;
    user.refreshToken = undefined; // sign out every existing session
    await user.save({ validateBeforeSave: false });

    return clearAuthCookies(res)
        .status(200)
        .json(new APIResponse(200, {}, "Password reset. Please log in again."));
});

const changeCurrentPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    if (!(await user.isPasswordCorrect(oldPassword))) {
        throw new APIError(400, "Current password is incorrect");
    }
    if (oldPassword === newPassword) {
        throw new APIError(
            400,
            "New password must be different from the current one",
        );
    }

    user.password = newPassword;
    // Rotating the refresh token signs out other devices; this one stays logged in
    const tokens = await issueTokens(user);

    return setAuthCookies(res, tokens)
        .status(200)
        .json(new APIResponse(200, {}, "Password changed"));
});

export {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
    refreshAccessToken,
    verifyEmail,
    resendEmailVerification,
    forgotPasswordRequest,
    resetForgotPassword,
    changeCurrentPassword,
};
