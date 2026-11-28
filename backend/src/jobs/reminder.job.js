import cron from "node-cron";
import { Transaction } from "../models/transaction.model.js";
import { TransactionStatus } from "../constants/constants.js";
import { endOfToday, startOfToday } from "../utils/date.js";
import { reminderMailgenContent, sendMail } from "../utils/mail.js";

const SEND_INTERVAL_MS = 1000; // stay under SMTP provider rate limits
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let isRunning = false;

const sendReminder = async (transaction, isOverdue) => {
    const { user } = transaction;
    if (!user?.isActive || !user.isEmailVerified) return false;

    const sent = await sendMail({
        email: user.email,
        subject: isOverdue
            ? "Overdue: BorrowBox reminder"
            : "Due today: BorrowBox reminder",
        mailgenContent: reminderMailgenContent(
            user.fullName,
            transaction,
            transaction.contact?.name ?? "a contact",
            isOverdue,
        ),
    });

    if (sent) {
        await Transaction.updateOne(
            { _id: transaction._id },
            isOverdue ? { overdueReminderSent: true } : { reminderSent: true },
        );
    }
    await sleep(SEND_INTERVAL_MS);
    return sent;
};

const findDue = (filter) =>
    Transaction.find({ status: TransactionStatus.ACTIVE, ...filter })
        .populate("user", "fullName email isActive isEmailVerified")
        .populate("contact", "name");

// Idempotent: the *ReminderSent flags make repeated runs safe.
const runReminders = async () => {
    if (isRunning) return { skipped: true };
    isRunning = true;

    const stats = { dueToday: 0, overdue: 0, sent: 0, failed: 0 };
    try {
        const [dueToday, overdue] = await Promise.all([
            findDue({
                reminderSent: { $ne: true },
                dueDate: { $gte: startOfToday(), $lte: endOfToday() },
            }),
            findDue({
                overdueReminderSent: { $ne: true },
                dueDate: { $lt: startOfToday() },
            }),
        ]);
        stats.dueToday = dueToday.length;
        stats.overdue = overdue.length;

        const jobs = [
            ...dueToday.map((t) => [t, false]),
            ...overdue.map((t) => [t, true]),
        ];
        for (const [transaction, isOverdue] of jobs) {
            try {
                (await sendReminder(transaction, isOverdue))
                    ? stats.sent++
                    : stats.failed++;
            } catch (error) {
                stats.failed++;
                console.error(
                    `Reminder failed for ${transaction._id}:`,
                    error.message,
                );
            }
        }
        console.log("Reminder run finished", stats);
        return stats;
    } finally {
        isRunning = false;
    }
};

const startReminderJob = () => {
    cron.schedule("0 9 * * *", runReminders, { timezone: "Asia/Kolkata" });
    console.log("Reminder job scheduled daily at 09:00 Asia/Kolkata");
};

export { runReminders, startReminderJob };
