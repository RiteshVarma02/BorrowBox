import cron from "node-cron";
import { Transaction } from "../models/transaction.model.js";
import { TransactionStatus } from "../constants/constants.js";
import { sendMail, reminderMailgenContent } from "../utils/mail.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const sendReminder = async (transaction, isOverdue) => {
    const user = transaction.user;

    if (!user || !user.isActive || !user.isEmailVerified) return;

    const ok = await sendMail({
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
    await sleep(1000); // Wait 1 second between emails to avoid hitting SMTP rate limits

    if (ok) {
        await Transaction.updateOne(
            { _id: transaction._id },
            isOverdue ? { overdueReminderSent: true } : { reminderSent: true },
        );
    }
};

const runReminders = async () => {
    console.log("Reminder job started");

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const dueToday = await Transaction.find({
        status: TransactionStatus.ACTIVE,
        reminderSent: false,
        dueDate: { $gte: startOfToday, $lte: endOfToday },
    })
        .populate("user", "fullName email isActive isEmailVerified")
        .populate("contact", "name");

    const overdue = await Transaction.find({
        status: TransactionStatus.ACTIVE,
        overdueReminderSent: false,
        dueDate: { $lt: startOfToday },
    })
        .populate("user", "fullName email isActive isEmailVerified")
        .populate("contact", "name");

    for (const t of dueToday) {
        try {
            await sendReminder(t, false);
        } catch (err) {
            console.error("Reminder failed for", t._id, err.message);
        }
    }
    for (const t of overdue) {
        try {
            await sendReminder(t, true);
        } catch (err) {
            console.error("Overdue reminder failed for", t._id, err.message);
        }
    }

    console.log("Reminder job finished");
};

const startReminderJob = () => {
    cron.schedule("0 9 * * *", runReminders, { timezone: "Asia/Kolkata" });
    console.log("Reminder job scheduled for 9:00 AM IST daily");
};

export { startReminderJob, runReminders };
