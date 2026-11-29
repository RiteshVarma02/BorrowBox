import { Contact } from "../models/contact.models.js";
import { Transaction } from "../models/transaction.model.js";
import { AssetTypes, TransactionStatus } from "../constants/constants.js";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { startOfToday } from "../utils/date.js";

const CONTACT_FIELDS = "name email phone";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const assertContactOwned = async (contactId, userId) => {
    const exists = await Contact.exists({ _id: contactId, user: userId });
    if (!exists) {
        throw new APIError(404, "Contact not found");
    }
};

const findOwnedTransaction = async (transactionId, userId) => {
    const transaction = await Transaction.findOne({
        _id: transactionId,
        user: userId,
    });
    if (!transaction) {
        throw new APIError(404, "Transaction not found");
    }
    return transaction;
};

const createTransaction = asyncHandler(async (req, res) => {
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

    await assertContactOwned(contactId, req.user._id);

    const isItem = assetType === AssetTypes.ITEM;
    const transaction = await Transaction.create({
        user: req.user._id,
        contact: contactId,
        type,
        assetType,
        item: isItem
            ? { name: item.name, description: item.description }
            : undefined,
        amount: isItem ? undefined : amount,
        currency: isItem ? undefined : currency,
        transactionDate,
        dueDate,
        notes,
        status: TransactionStatus.ACTIVE,
        reminderSent: false,
        overdueReminderSent: false,
    });

    return res
        .status(201)
        .json(new APIResponse(201, transaction, "Transaction created"));
});

const getTransactions = asyncHandler(async (req, res) => {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);
    const { status, type, assetType, contactId, search, overdue } = req.query;

    const filter = { user: req.user._id };
    if (status) filter.status = status;
    if (type) filter.type = type;
    if (assetType) filter.assetType = assetType;
    if (contactId) filter.contact = contactId;

    if (search?.trim()) {
        const pattern = escapeRegex(search.trim());
        filter.$or = [
            { "item.name": { $regex: pattern, $options: "i" } },
            { notes: { $regex: pattern, $options: "i" } },
        ];
    }

    if (overdue === "true") {
        filter.status = TransactionStatus.ACTIVE;
        filter.dueDate = { $lt: startOfToday() };
    }

    const [total, transactions] = await Promise.all([
        Transaction.countDocuments(filter),
        Transaction.find(filter)
            .populate("contact", CONTACT_FIELDS)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
    ]);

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
            "Transactions fetched",
        ),
    );
});

const getTransactionById = asyncHandler(async (req, res) => {
    const transaction = await Transaction.findOne({
        _id: req.params.transactionId,
        user: req.user._id,
    }).populate("contact", CONTACT_FIELDS);

    if (!transaction) {
        throw new APIError(404, "Transaction not found");
    }

    return res
        .status(200)
        .json(new APIResponse(200, transaction, "Transaction fetched"));
});

const updateTransaction = asyncHandler(async (req, res) => {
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

    const transaction = await findOwnedTransaction(
        req.params.transactionId,
        req.user._id,
    );

    if (transaction.status === TransactionStatus.RETURNED) {
        throw new APIError(409, "Returned transactions can't be edited");
    }

    if (contactId && contactId !== transaction.contact.toString()) {
        await assertContactOwned(contactId, req.user._id);
        transaction.contact = contactId;
    }
    if (type) transaction.type = type;
    if (notes !== undefined) transaction.notes = notes;

    const nextAssetType = assetType ?? transaction.assetType;
    if (nextAssetType === AssetTypes.ITEM) {
        const name = item?.name ?? transaction.item?.name;
        if (!name) {
            throw new APIError(422, "Received Data is not valid!", [
                { "item.name": "Item name is required" },
            ]);
        }
        transaction.assetType = AssetTypes.ITEM;
        transaction.item = {
            name,
            description: item?.description ?? transaction.item?.description,
        };
        transaction.amount = undefined;
        transaction.currency = undefined;
    } else {
        const nextAmount = amount ?? transaction.amount;
        if (!(nextAmount > 0)) {
            throw new APIError(422, "Received Data is not valid!", [
                { amount: "Amount must be greater than 0" },
            ]);
        }
        transaction.assetType = AssetTypes.MONEY;
        transaction.amount = nextAmount;
        transaction.currency = currency ?? transaction.currency ?? "INR";
        transaction.item = undefined;
    }

    // The edit form always sends dueDate, so compare calendar days
    const toDay = (value) =>
        value && new Date(value).toISOString().slice(0, 10);
    if (dueDate && toDay(dueDate) !== toDay(transaction.dueDate)) {
        transaction.dueDate = dueDate;
        transaction.reminderSent = false;
        transaction.overdueReminderSent = false;
    }

    await transaction.save();
    await transaction.populate("contact", CONTACT_FIELDS);

    return res
        .status(200)
        .json(new APIResponse(200, transaction, "Transaction updated"));
});

const deleteTransaction = asyncHandler(async (req, res) => {
    const transaction = await findOwnedTransaction(
        req.params.transactionId,
        req.user._id,
    );
    await transaction.deleteOne();

    return res
        .status(200)
        .json(new APIResponse(200, {}, "Transaction deleted"));
});

const updateTransactionStatus = asyncHandler(async (req, res) => {
    const { transactionStatus } = req.body;
    const transaction = await findOwnedTransaction(
        req.params.transactionId,
        req.user._id,
    );

    transaction.status = transactionStatus;
    transaction.returnedAt =
        transactionStatus === TransactionStatus.RETURNED
            ? new Date()
            : undefined;

    await transaction.save();
    await transaction.populate("contact", CONTACT_FIELDS);

    return res
        .status(200)
        .json(new APIResponse(200, transaction, "Transaction status updated"));
});

export {
    createTransaction,
    getTransactions,
    getTransactionById,
    updateTransaction,
    deleteTransaction,
    updateTransactionStatus,
};
