import mongoose from "mongoose";
import { Transaction } from "../models/transaction.model.js";
import {
    AssetTypes,
    TransactionStatus,
    TransactionTypes,
} from "../constants/constants.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { endOfToday, startOfToday } from "../utils/date.js";

const getDashboard = asyncHandler(async (req, res) => {
    // aggregate() does not cast strings to ObjectId, so do it explicitly
    const userId = new mongoose.Types.ObjectId(String(req.user._id));
    const active = { user: userId, status: TransactionStatus.ACTIVE };

    const [
        totalActive,
        totalReturned,
        totalOverdue,
        moneyTotals,
        dueToday,
        recentTransactions,
    ] = await Promise.all([
        Transaction.countDocuments(active),
        Transaction.countDocuments({
            user: userId,
            status: TransactionStatus.RETURNED,
        }),
        Transaction.countDocuments({
            ...active,
            dueDate: { $lt: startOfToday() },
        }),
        Transaction.aggregate([
            { $match: { ...active, assetType: AssetTypes.MONEY } },
            { $group: { _id: "$type", total: { $sum: "$amount" } } },
        ]),
        Transaction.find({
            ...active,
            dueDate: { $gte: startOfToday(), $lte: endOfToday() },
        }).populate("contact", "name"),
        Transaction.find({ user: userId })
            .sort({ createdAt: -1 })
            .limit(5)
            .populate("contact", "name"),
    ]);

    const totalFor = (type) =>
        moneyTotals.find((m) => m._id === type)?.total ?? 0;

    return res.status(200).json(
        new APIResponse(
            200,
            {
                summary: {
                    totalActive,
                    totalReturned,
                    totalOverdue,
                    moneyLent: totalFor(TransactionTypes.LEND),
                    moneyBorrowed: totalFor(TransactionTypes.BORROW),
                },
                dueToday,
                recentTransactions,
            },
            "Dashboard fetched",
        ),
    );
});

export { getDashboard };
