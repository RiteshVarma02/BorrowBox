import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { Transaction } from "../models/transaction.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Contact } from "../models/contact.models.js";
import {
    AssetTypes,
    availableTransactionStatus,
    TransactionStatus,
} from "../constants/constants.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const createTransaction = asyncHandler(async (req, res) => {
    const user = req.user;
    const {
        contactId,
        type,
        assetType,
        item,
        amount,
        currency,
        transactionDate,
        dueDate,
        notes,
    } = req.body;

    const contact = await Contact.findOne({ _id: contactId, user: user._id });

    if (!contact) {
        throw new APIError(404, "Contact not found.");
    }

    if (assetType === AssetTypes.ITEM && !item?.name) {
        throw new APIError(400, "Item name is required.");
    }

    if (assetType === AssetTypes.MONEY && (!amount || amount <= 0)) {
        throw new APIError(400, "Amount should be greater than 0.");
    }

    const transaction = await Transaction.create({
        user: user._id,
        contact: contactId,
        type,
        assetType,
        item: assetType === AssetTypes.ITEM ? item : undefined,
        amount: assetType === AssetTypes.MONEY ? amount : undefined,
        currency:
            assetType === AssetTypes.MONEY && currency ? currency : undefined,
        transactionDate: transactionDate ? transactionDate : undefined,
        dueDate,
        status: TransactionStatus.ACTIVE,
        notes,
        reminderSent: false,
        overdueReminderSent: false,
    });

    if (!transaction) {
        throw new APIError(
            400,
            "Some error occured while creating transaction.",
        );
    }
    return res
        .status(201)
        .json(
            new APIResponse(
                201,
                transaction,
                "Transaction created successfully.",
            ),
        );
});

const getTransactions = asyncHandler(async (req, res) => {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    const { status, type, assetType, contactId, search, overdue } = req.query;

    const filter = { user: req.user._id };

    if (status) {
        filter.status = status;
    }

    if (type) {
        filter.type = type;
    }

    if (assetType) {
        filter.assetType = assetType;
    }

    if (contactId) {
        filter.contact = contactId;
    }

    if (search) {
        const safeSearch = escapeRegex(String(search).trim());

        filter.$or = [
            { "item.name": { $regex: safeSearch, $options: "i" } },
            { notes: { $regex: safeSearch, $options: "i" } },
        ];
    }

    if (overdue === "true") {
        filter.status = TransactionStatus.ACTIVE;
        filter.dueDate = { $lt: new Date() };
    }

    const total = await Transaction.countDocuments(filter);

    const transactions = await Transaction.find(filter)
        .populate("contact", "name email phone")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);

    return res.status(200).json(
        new APIResponse(
            200,
            {
                data: transactions,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                },
            },
            "Transactions fetched successfully.",
        ),
    );
});

const getTransactionById = asyncHandler(async (req, res) => {
    const user = req.user;
    const { transactionId } = req.params;

    const transaction = await Transaction.findOne({
        user: user._id,
        _id: transactionId,
    }).populate("contact", "name email phone");

    if (!transaction) {
        throw new APIError(404, "Transaction Not found");
    }

    return res
        .status(200)
        .json(
            new APIResponse(
                200,
                transaction,
                "Transaction fetched successfully.",
            ),
        );
});

const updateTransaction = asyncHandler(async (req, res) => {
    const user = req.user;
    const { transactionId } = req.params;
    const {
        contactId,
        type,
        assetType,
        item,
        amount,
        currency,
        dueDate,
        notes,
    } = req.body;

    const transaction = await Transaction.findOne({
        _id: transactionId,
        user: user._id,
    });

    if (!transaction) {
        throw new APIError(404, "Transaction not found.");
    }

    if (contactId && contactId != transaction.contact.toString()) {
        const contact = await Contact.findOne({
            _id: contactId,
            user: user._id,
        });

        if (!contact) {
            throw new APIError(404, "Contact not found.");
        }

        transaction.contact = contactId;
    }

    if (transaction.status === TransactionStatus.RETURNED) {
        throw new APIError(409, "Cannot edit a Returned Transaction.");
    }

    if (dueDate && dueDate != transaction.dueDate)
        transaction.dueDate = dueDate;

    if (notes !== undefined) transaction.notes = notes;

    if (type) transaction.type = type;

    if (assetType && assetType === AssetTypes.ITEM && item?.name) {
        transaction.item = item;
        transaction.amount = undefined;
        transaction.currency = undefined;
    }

    if (assetType && assetType === AssetTypes.MONEY && amount > 0) {
        transaction.amount = amount;
        transaction.currency = currency;
        transaction.item = undefined;
    }

    if (assetType && assetType === AssetTypes.MONEY && amount <= 0) {
        throw new APIError(400, "Invalid Amount");
    }

    if (dueDate) {
        transaction.reminderSent = false;
        transaction.overdueReminderSent = false;
    }

    await transaction.save();
    return res
        .status(200)
        .json(
            new APIResponse(
                200,
                transaction,
                "Transaction Updated successfully.",
            ),
        );
});

const deleteTransaction = asyncHandler(async (req, res) => {
    const user = req.user;
    const { transactionId } = req.params;

    const transaction = await Transaction.findOne({
        _id: transactionId,
        user: user._id,
    });

    if (!transaction) {
        throw new APIError(404, "Transaction not found");
    }

    await transaction.deleteOne();

    return res
        .status(200)
        .json(new APIResponse(200, {}, "Transaction deleted successfully."));
});

const updateTransactionStatus = asyncHandler(async (req, res) => {
    const user = req.user;
    const { transactionId } = req.params;
    const { transactionStatus } = req.body;
    const transaction = await Transaction.findOne({
        user: user._id,
        _id: transactionId,
    });

    if (!transaction) {
        throw new APIError(404, "Transaction not found.");
    }

    transaction.status = transactionStatus;
    transaction.returnedAt =
        transactionStatus === TransactionStatus.RETURNED
            ? Date.now()
            : undefined;

    await transaction.save();

    return res
        .status(200)
        .json(
            new APIResponse(
                200,
                transaction,
                "Transaction status updated successfully.",
            ),
        );
});

export {
    createTransaction,
    getTransactionById,
    getTransactions,
    updateTransaction,
    deleteTransaction,
    updateTransactionStatus,
};
