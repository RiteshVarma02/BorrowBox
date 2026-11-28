import { Contact } from "../models/contact.models.js";
import { Transaction } from "../models/transaction.model.js";
import { APIError } from "../utils/APIError.js";
import { APIResponse } from "../utils/APIResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const EDITABLE_FIELDS = ["name", "email", "phone", "notes"];

const pickEditable = (body) =>
    Object.fromEntries(
        EDITABLE_FIELDS.filter((key) => body[key] !== undefined).map((key) => [
            key,
            body[key],
        ]),
    );

const createContact = asyncHandler(async (req, res) => {
    const contact = await Contact.create({
        ...pickEditable(req.body),
        user: req.user._id,
    });

    return res
        .status(201)
        .json(new APIResponse(201, contact, "Contact created"));
});

const getContacts = asyncHandler(async (req, res) => {
    const contacts = await Contact.find({ user: req.user._id }).sort({
        name: 1,
    });

    return res
        .status(200)
        .json(new APIResponse(200, contacts, "Contacts fetched"));
});

const getContactById = asyncHandler(async (req, res) => {
    const contact = await Contact.findOne({
        _id: req.params.contactId,
        user: req.user._id,
    });

    if (!contact) {
        throw new APIError(404, "Contact not found");
    }

    return res
        .status(200)
        .json(new APIResponse(200, contact, "Contact fetched"));
});

const updateContact = asyncHandler(async (req, res) => {
    const updates = pickEditable(req.body);

    if (Object.keys(updates).length === 0) {
        throw new APIError(400, "No valid fields to update");
    }

    const contact = await Contact.findOneAndUpdate(
        { _id: req.params.contactId, user: req.user._id },
        { $set: updates },
        { returnDocument: "after", runValidators: true },
    );

    if (!contact) {
        throw new APIError(404, "Contact not found");
    }

    return res
        .status(200)
        .json(new APIResponse(200, contact, "Contact updated"));
});

const deleteContact = asyncHandler(async (req, res) => {
    const filter = { _id: req.params.contactId, user: req.user._id };

    const contact = await Contact.findOne(filter);
    if (!contact) {
        throw new APIError(404, "Contact not found");
    }

    const hasTransactions = await Transaction.exists({
        contact: contact._id,
        user: req.user._id,
    });
    if (hasTransactions) {
        throw new APIError(
            409,
            "This contact has transactions. Delete those first.",
        );
    }

    await contact.deleteOne();

    return res.status(200).json(new APIResponse(200, {}, "Contact deleted"));
});

export {
    createContact,
    getContacts,
    getContactById,
    updateContact,
    deleteContact,
};
