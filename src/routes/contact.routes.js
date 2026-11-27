import { Router } from "express";
import {
    createContact,
    getContactById,
    getContacts,
    updateContact,
    deleteContact,
} from "../controllers/contact.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
    contactIdParamValidator,
    createContactValidator,
    updateContactValidator,
} from "../validators/contact.validator.js";

const router = Router();

router
    .route("/")
    .post(verifyJWT, createContactValidator(), validate, createContact)
    .get(verifyJWT, getContacts);

router
    .route("/:contactId")
    .get(verifyJWT, contactIdParamValidator(), validate, getContactById)
    .patch(verifyJWT, updateContactValidator(), validate, updateContact)
    .delete(verifyJWT, contactIdParamValidator(), validate, deleteContact);

export default router;
