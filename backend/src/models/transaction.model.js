import mongoose, { Schema } from "mongoose";
import {
    AssetTypes,
    availableAssetTypes,
    availableTransactionStatus,
    availableTransactionTypes,
    TransactionStatus,
    TransactionTypes,
} from "../constants/constants.js";

const transactionSchema = new Schema(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        contact: {
            type: Schema.Types.ObjectId,
            ref: "Contact",
            required: true,
        },
        type: {
            type: String,
            enum: availableTransactionTypes,
            default: TransactionTypes.LEND,
        },
        assetType: {
            type: String,
            enum: availableAssetTypes,
            default: AssetTypes.MONEY,
        },
        item: {
            name: {
                type: String,
            },
            description: {
                type: String,
            },
        },
        amount: {
            type: Number,
        },
        currency: {
            type: String,
            default: function () {
                return this.assetType === AssetTypes.MONEY ? "INR" : undefined;
            },
        },
        transactionDate: {
            type: Date,
            default: Date.now,
            required: true,
        },
        dueDate: {
            type: Date,
            default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
        status: {
            type: String,
            enum: availableTransactionStatus,
            default: TransactionStatus.ACTIVE,
        },
        returnedAt: {
            type: Date,
        },
        reminderSent: {
            type: Boolean,
        },
        overdueReminderSent: {
            type: Boolean,
        },
        notes: {
            type: String,
        },
    },
    {
        timestamps: true,
    },
);

transactionSchema.index({ user: 1, createdAt: -1 });
transactionSchema.index({ user: 1, status: 1, dueDate: 1 });
transactionSchema.index({ status: 1, dueDate: 1 });

export const Transaction = mongoose.model("Transaction", transactionSchema);
