import { Router } from "express";
import {
    createTransaction,
    deleteTransaction,
    getTransactionById,
    getTransactions,
    updateTransaction,
    updateTransactionStatus,
} from "../controllers/transaction.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
    createTransactionValidator,
    listTransactionsValidator,
    transactionIdParamValidator,
    updateTransactionStatusValidator,
    updateTransactionValidator,
} from "../validators/transaction.validator.js";

const router = Router();
router.use(verifyJWT);

router
    .route("/")
    .get(listTransactionsValidator(), validate, getTransactions)
    .post(createTransactionValidator(), validate, createTransaction);

router
    .route("/:transactionId")
    .get(transactionIdParamValidator(), validate, getTransactionById)
    .patch(updateTransactionValidator(), validate, updateTransaction)
    .delete(transactionIdParamValidator(), validate, deleteTransaction);

router
    .route("/:transactionId/updatestatus")
    .patch(
        updateTransactionStatusValidator(),
        validate,
        updateTransactionStatus,
    );

export default router;
