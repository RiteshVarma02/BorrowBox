import jwt from "jsonwebtoken";
import { APIResponse } from "./../utils/APIResponse.js";
import { APIError } from "./../utils/APIError.js";
import { asyncHandler } from "./../utils/asyncHandler.js";
import { User } from "./../models/user.models.js";
import {
    sendMail,
    emailVerificationMailgenContent,
    forgotpasswordMailgenContent,
} from "./../utils/mail.js";
import crypto from "crypto";

const AUTH_USER_SAFE_FIELDS =
    "-password -forgotpasswordToken -forgotPasswordExpiry -refreshToken -emailVerificationToken -emailVerificationExpiry";

const generateAccessAndRefreshTokens = async (userId) => {
    try {
        const user = await User.findById(userId);
        const accessToken = await user.generateAccessToken();
        const refreshToken = await user.generateRefreshToken();
        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });
        return { accessToken, refreshToken };
    } catch (error) {
        throw new APIError(
            500,
            "Something wrong occurred while generating Access Tokens.",
        );
    }
};

const getUserFromAccessToken = async (req) => {
    const accessToken =
        req.cookies?.accessToken ||
        req.header("Authorization")?.replace("Bearer ", "");

    if (!accessToken) {
        return null;
    }

    try {
        const decodedToken = jwt.verify(
            accessToken,
            process.env.ACCESS_TOKEN_SECRET,
        );

        const user = await User.findById(decodedToken?._id).select(
            AUTH_USER_SAFE_FIELDS,
        );
        if (!user.isActive) {
            throw new APIError(403, "User account is inactive");
        }
        return user;
    } catch {
        return null;
    }
};

const registerUser = asyncHandler(async (req, res) => {
    const { email, fullName, password, role } = req.body;
    const existingUser = await User.findOne({ email: email });
    if (existingUser) {
        throw new APIError(409, "This email is already registered!", []);
    }

    const user = await User.create({
        email,
        fullName,
        password,
    });

    const { unhashedToken, hashedToken, tokenExpiry } =
        await user.generateTemporaryToken();

    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;

    await user.save({ validateBeforeSave: false });

    await sendMail({
        email: user?.email,
        subject: "Please verify your email",
        mailgenContent: emailVerificationMailgenContent(
            user.fullName,
            `${req.protocol}://${req.get("host")}/api/v1/auth/verify-email/${unhashedToken}`,
        ),
    });

    const createdUser = await User.findById(user._id).select(
        AUTH_USER_SAFE_FIELDS,
    );

    if (!createdUser) {
        throw new APIError(
            500,
            "Something went wrong while registering a new User",
        );
    }

    return res
        .status(201)
        .json(
            new APIResponse(
                201,
                { user: createdUser },
                "User is registered successfully and Verification email is sent via mail",
            ),
        );
});

const loginUser = asyncHandler(async (req, res) => {
    const alreadyLoggedInUser = await getUserFromAccessToken(req);

    if (alreadyLoggedInUser) {
        return res
            .status(200)
            .json(
                new APIResponse(
                    200,
                    { user: alreadyLoggedInUser },
                    "User is already logged in",
                ),
            );
    }

    const { email, password } = req.body;
    if (!email) {
        throw new APIError(400, "Email is required");
    }
    const user = await User.findOne({ email });
    if (!user) {
        throw new APIError(400, "User does not exists");
    }

    if (!user.isActive) {
        throw new APIError(403, "User account is inactive");
    }

    const isPasswordCorrect = await user.isPasswordCorrect(password);
    if (!isPasswordCorrect) {
        throw new APIError(400, "Invalid Credentials");
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(
        user._id,
    );

    const loggedInUser = await User.findById(user._id).select(
        AUTH_USER_SAFE_FIELDS,
    );

    const options = {
        httpOnly: true,
        secure: true,
    };

    return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new APIResponse(
                200,
                {
                    user: loggedInUser,
                    accessToken,
                    refreshToken,
                },
                "User logged in Successfully!",
            ),
        );
});

const logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $set: {
                refreshToken: "",
            },
        },
        {
            new: true,
        },
    );

    const options = {
        httpOnly: true,
        secure: true,
    };

    return res
        .status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(new APIResponse(200, {}, "User logged out"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
    const user = req.user;
    return res
        .status(200)
        .json(new APIResponse(200, { user }, "Current User information."));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingToken = req.cookies.refreshToken || req.body.refreshToken;

    if (!incomingToken) {
        throw new APIError(401, "Unauthorized Access");
    }

    try {
        const decodedToken = jwt.verify(
            incomingToken,
            process.env.REFRESH_TOKEN_SECRET,
        );

        const user = await User.findById(decodedToken?._id);
        if (!user) {
            throw new APIError(401, "Invalid refresh token");
        }

        if (incomingToken != user?.refreshToken) {
            throw new APIError(401, "Refresh token expired!");
        }

        const options = {
            httpOnly: true,
            secure: true,
        };

        const { accessToken, refreshToken: newRefreshToken } =
            await generateAccessAndRefreshTokens(user._id);
        user.refreshToken = newRefreshToken;
        await user.save();

        return res
            .status(200)
            .cookie("accessToken", accessToken, options)
            .cookie("refreshToken", newRefreshToken, options)
            .json(
                new APIResponse(
                    200,
                    { accessToken, refreshToken: newRefreshToken },
                    "Access Token refreshed",
                ),
            );
    } catch (error) {
        throw new APIError(401, "Invalid Refresh Token");
    }
});

const verifyEmail = asyncHandler(async (req, res) => {
    const { verificationToken } = req.params;

    if (!verificationToken) {
        throw new APIError(400, "Email verification Token is missing!");
    }
    let hashedToken = crypto
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex");

    const user = await User.findOne({
        emailVerificationToken: hashedToken,
        emailVerificationExpiry: { $gt: Date.now() },
    });

    if (!user) {
        throw new APIError(400, "Token is invalid or Expired");
    }

    user.emailVerificationToken = undefined;
    user.emailVerificationExpiry = undefined;

    user.isEmailVerified = true;
    await user.save({ validateBeforeSave: false });

    return res.status(200).json(
        new APIResponse(
            200,
            {
                isEmailVerified: true,
            },
            "Email verified Successfully",
        ),
    );
});

const resendEmailVerification = asyncHandler(async (req, res) => {
    let user = req.user;
    user = await User.findById(user._id);

    if (!user) {
        throw new APIError(400, "User alreday exists!");
    }
    if (user.isEmailVerified) {
        throw new APIError(409, "Email is already verified");
    }

    const { unhashedToken, hashedToken, tokenExpiry } =
        await user.generateTemporaryToken();
    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;

    await user.save({ validateBeforeSave: false });

    sendMail({
        email: user?.email,
        subject: "Resend: Please verify your email",
        mailgenContent: emailVerificationMailgenContent(
            user.fullName,
            `${req.protocol}://${req.get("host")}/api/v1/auth/verify-email/${unhashedToken}`,
        ),
    });

    res.status(200).json(
        new APIResponse(200, {}, "Email verification link resent successfully"),
    );
});

const forgotPasswordRequest = asyncHandler(async (req, res) => {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
        throw new APIError(404, "User does not exist");
    }

    const { unhashedToken, hashedToken, tokenExpiry } =
        await user.generateTemporaryToken();

    user.forgotPasswordToken = hashedToken;
    user.forgotPasswordExpiry = tokenExpiry;

    await user.save({ validateBeforeSave: false });
    console.log(
        `Forgot Password Link: ${process.env.FORGOT_PASSWORD_REDIRECT_URL}/${unhashedToken}`,
    );
    // sendMail({
    //     email: user?.email,
    //     subject: "Forgot Password Request",
    //     mailgenContent: forgotpasswordMailgenContent(
    //         user.fullName,
    //         `${process.env.FORGOT_PASSWORD_REDIRECT_URL}/${unhashedToken}`,
    //     ),
    // });

    res.status(200).json(
        new APIResponse(200, {}, "Forgot Password Request sent successfully"),
    );
});

const resetForgotPassword = asyncHandler(async (req, res) => {
    let { forgotPasswordToken } = req.params;
    const { newPassword } = req.body;

    let hashedToken = crypto
        .createHash("sha256")
        .update(forgotPasswordToken)
        .digest("hex");

    const user = await User.findOne({
        forgotPasswordToken: hashedToken,
        forgotPasswordExpiry: { $gt: Date.now() },
    });

    if (!user) {
        throw new APIError(409, "Token is invalid or expired");
    }

    user.password = newPassword;
    user.forgotPasswordToken = undefined;
    user.forgotPasswordExpiry = undefined;
    await user.save({ validateBeforeSave: false });

    res.status(200).json(
        new APIResponse(200, {}, "Password reset successyfully!"),
    );
});

const changeCurrentPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;

    const user = await User.findById(req.user?._id);
    const isPasswordCorrect = user.isPasswordCorrect(oldPassword);

    if (!isPasswordCorrect) {
        throw new APIError(400, "Invalid old Password");
    }

    user.password = newPassword;
    await user.save({ validateBeforeSave: false });

    res.status(200).json(
        new APIResponse(200, {}, "Password changed successfully"),
    );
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
