import { Contact } from "../models/contact.models.js";
import { APIError } from "../utils/APIError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { APIResponse } from "../utils/APIResponse.js";
import { Transaction } from "../models/transaction.model.js";

const createContact = asyncHandler(async (req, res) => {
    const { name, email, phone, notes } = req.body;

    const contact = await Contact.create({
        user: req.user._id,
        name,
        email,
        phone,
        notes,
    });

    return res
        .status(201)
        .json(new APIResponse(201, contact, "Contact created successfully."));
});

const getContacts = asyncHandler(async (req, res) => {
    const contacts = await Contact.find({ user: req.user._id }).sort({
        name: 1,
    });

    if (!contacts) {
        throw new APIError(404, "No contact Found");
    }
    return res
        .status(200)
        .json(new APIResponse(200, contacts, "Contacts fetched successfully."));
});

const getContactById = asyncHandler(async (req, res) => {
    const contactId = req.params.contactId;
    const contact = await Contact.findOne({
        _id: contactId,
        user: req.user._id,
    });

    if (!contact) {
        throw new APIError(404, "No contact found");
    }

    return res
        .status(200)
        .json(new APIResponse(200, contact, "Contact fetched successfully."));
});

const updateContact = asyncHandler(async (req, res) => {
    const contactId = req.params.contactId;
    const user = req.user;
    const allowed = ["name", "email", "phone", "notes"];
    const updates = {};

    for (const key of allowed) {
        if (req.body[key] != undefined) updates[key] = req.body[key];
    }

    if (Object.keys(updates).length === 0) {
        throw new APIError(400, "No valid fields found for Updates.");
    }

    const contact = await Contact.findOneAndUpdate(
        {
            _id: contactId,
            user: user._id,
        },
        {
            $set: updates,
        },
        {
            new: true,
        },
    );

    if (!contact) {
        throw new APIError(404, "No such contact found.");
    }

    return res
        .status(200)
        .json(new APIResponse(200, contact, "Contact updated successfully."));
});

const deleteContact = asyncHandler(async (req, res) => {
    const user = req.user;
    const contactId = req.params.contactId;

    const contact = await Contact.findOne({ _id: contactId, user: user._id });

    if (!contact) {
        throw new APIError(404, "Contact no found");
    }

    const hasTransactions = await Transaction.exists({
        contact: contactId,
        user: user._id,
    });

    if (hasTransactions) {
        throw new APIError(
            409,
            "Contact has Transactions. Delete them first to delete the contact.",
        );
    }

    await contact.deleteOne();

    return res
        .status(200)
        .json(new APIResponse(200, {}, "Contact deteled successfully."));
});

export {
    createContact,
    getContacts,
    getContactById,
    updateContact,
    deleteContact,
};
