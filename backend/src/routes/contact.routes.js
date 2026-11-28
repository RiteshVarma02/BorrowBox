import { Router } from "express";
import {
    createContact,
    deleteContact,
    getContactById,
    getContacts,
    updateContact,
} from "../controllers/contact.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
    contactIdParamValidator,
    createContactValidator,
    updateContactValidator,
} from "../validators/contact.validator.js";

const router = Router();
router.use(verifyJWT);

router
    .route("/")
    .get(getContacts)
    .post(createContactValidator(), validate, createContact);

router
    .route("/:contactId")
    .get(contactIdParamValidator(), validate, getContactById)
    .patch(updateContactValidator(), validate, updateContact)
    .delete(contactIdParamValidator(), validate, deleteContact);

export default router;
