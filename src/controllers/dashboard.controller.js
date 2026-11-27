import mongoose from "mongoose";
import { Transaction } from "../models/transaction.model.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    AssetTypes,
    TransactionStatus,
    TransactionTypes,
} from "../constants/constants.js";

const getDashboard = asyncHandler(async (req, res) => {
    const userId = new mongoose.Types.ObjectId(req.user._id); // needed for aggregate()

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const [
        totalActive,
        totalReturned,
        totalOverdue,
        moneyTotals,
        dueToday,
        recentTransactions,
    ] = await Promise.all([
        Transaction.countDocuments({
            user: userId,
            status: TransactionStatus.ACTIVE,
        }),
        Transaction.countDocuments({
            user: userId,
            status: TransactionStatus.RETURNED,
        }),
        Transaction.countDocuments({
            user: userId,
            status: TransactionStatus.ACTIVE,
            dueDate: { $lt: new Date() },
        }),
        Transaction.aggregate([
            {
                $match: {
                    user: userId,
                    status: TransactionStatus.ACTIVE,
                    assetType: AssetTypes.MONEY,
                },
            },
            {
                $group: {
                    _id: "$type",
                    total: { $sum: "$amount" },
                },
            },
        ]),
        Transaction.find({
            user: userId,
            status: TransactionStatus.ACTIVE,
            dueDate: { $gte: startOfToday, $lte: endOfToday },
        }).populate("contact", "name"),
        Transaction.find({ user: userId })
            .sort({ createdAt: -1 })
            .limit(5)
            .populate("contact", "name"),
    ]);

    const moneyLent =
        moneyTotals.find((m) => m._id === TransactionTypes.LEND)?.total ?? 0;
    const moneyBorrowed =
        moneyTotals.find((m) => m._id === TransactionTypes.BORROW)?.total ?? 0;

    return res.status(200).json(
        new APIResponse(
            200,
            {
                summary: {
                    totalActive,
                    totalReturned,
                    totalOverdue,
                    moneyLent,
                    moneyBorrowed,
                },
                dueToday,
                recentTransactions,
            },
            "Dashboard fetched successfully",
        ),
    );
});

export { getDashboard };
