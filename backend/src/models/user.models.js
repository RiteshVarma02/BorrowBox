import mongoose, { Schema } from "mongoose";
import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { UserRolesEnum, availableUserRoles } from "../constants/constants.js";
import { JWT_ALGORITHM, hashToken } from "../utils/auth.js";

const TEMPORARY_TOKEN_TTL_MS = 20 * 60 * 1000;

// Fields that must never leave the server
export const USER_SAFE_FIELDS =
    "-password -refreshToken -forgotPasswordToken -forgotPasswordExpiry -emailVerificationToken -emailVerificationExpiry";

const UserSchema = new Schema(
    {
        avatar: {
            type: {
                url: String,
                localPath: String,
            },
            default: {
                url: "https://placehold.co/200x200",
                localPath: "",
            },
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
        },
        fullName: {
            type: String,
            trim: true,
        },
        password: {
            type: String,
            required: [true, "Password is required"],
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        isEmailVerified: {
            type: Boolean,
            default: false,
        },
        // SHA-256 hash of the current refresh token (never the raw token)
        refreshToken: String,
        forgotPasswordToken: String,
        forgotPasswordExpiry: Date,
        emailVerificationToken: String,
        emailVerificationExpiry: Date,
        role: {
            type: String,
            enum: availableUserRoles,
            default: UserRolesEnum.USER,
        },
    },
    { timestamps: true },
);

UserSchema.pre("save", async function () {
    if (!this.isModified("password")) return;
    this.password = await bcrypt.hash(this.password, 12);
});

UserSchema.methods.isPasswordCorrect = function (password) {
    return bcrypt.compare(String(password), this.password);
};

UserSchema.methods.generateAccessToken = function () {
    return jwt.sign({ _id: this._id }, env.accessTokenSecret, {
        algorithm: JWT_ALGORITHM,
        expiresIn: env.accessTokenExpiry,
    });
};

UserSchema.methods.generateRefreshToken = function () {
    return jwt.sign({ _id: this._id }, env.refreshTokenSecret, {
        algorithm: JWT_ALGORITHM,
        expiresIn: env.refreshTokenExpiry,
    });
};

UserSchema.methods.generateTemporaryToken = function () {
    const unhashedToken = crypto.randomBytes(32).toString("hex");
    return {
        unhashedToken,
        hashedToken: hashToken(unhashedToken),
        tokenExpiry: Date.now() + TEMPORARY_TOKEN_TTL_MS,
    };
};

export const User = mongoose.model("User", UserSchema);
