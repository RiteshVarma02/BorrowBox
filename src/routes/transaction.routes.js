import { Router } from "express";
import {
    createTransaction,
    getTransactionById,
    getTransactions,
    updateTransaction,
    deleteTransaction,
    updateTransactionStatus,
} from "../controllers/transaction.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
    createTransactionValidator,
    updateTransactionValidator,
    listTransactionsValidator,
    transactionIdParamValidator,
} from "../validators/transaction.validator.js";

const router = Router();

router
    .route("/")
    .get(verifyJWT, listTransactionsValidator(), validate, getTransactions)
    .post(verifyJWT, createTransactionValidator(), validate, createTransaction);

router
    .route("/:transactionId")
    .get(verifyJWT, transactionIdParamValidator(), validate, getTransactionById)
    .patch(verifyJWT, updateTransactionValidator(), validate, updateTransaction)
    .delete(
        verifyJWT,
        transactionIdParamValidator(),
        validate,
        deleteTransaction,
    );

router
    .route("/:transactionId/updatestatus")
    .patch(
        verifyJWT,
        transactionIdParamValidator(),
        validate,
        updateTransactionStatus,
    );

export default router;
