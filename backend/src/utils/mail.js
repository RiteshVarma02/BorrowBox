import Mailgen from "mailgen";
import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { AssetTypes, TransactionTypes } from "../constants/constants.js";

const mailGenerator = new Mailgen({
    theme: "default",
    product: { name: "BorrowBox", link: env.clientUrl },
});

const transporter = env.smtp.host
    ? nodemailer.createTransport({
          host: env.smtp.host,
          port: env.smtp.port,
          secure: env.smtp.port === 465,
          auth: { user: env.smtp.user, pass: env.smtp.pass },
      })
    : null;

if (!transporter) {
    console.warn("SMTP_HOST is not set: emails will be skipped");
}

// Returns true when the email was accepted by the SMTP server.
// Never throws: a mail outage must not break the request that triggered it.
const sendMail = async ({ email, subject, mailgenContent }) => {
    if (!transporter) return false;

    try {
        await transporter.sendMail({
            from: env.smtp.from,
            to: email,
            subject,
            text: mailGenerator.generatePlaintext(mailgenContent),
            html: mailGenerator.generate(mailgenContent),
        });
        return true;
    } catch (error) {
        console.error(`Email "${subject}" failed:`, error.message);
        return false;
    }
};

const emailVerificationMailgenContent = (fullName, verificationUrl) => ({
    body: {
        name: fullName,
        intro: "Welcome to BorrowBox! We're excited to have you on board.",
        action: {
            instruction:
                "Please verify your email address. The link expires in 20 minutes.",
            button: {
                color: "#4f46e5",
                text: "Verify email",
                link: verificationUrl,
            },
        },
        outro: "If you didn't create an account, you can ignore this email.",
    },
});

const forgotPasswordMailgenContent = (fullName, passwordResetUrl) => ({
    body: {
        name: fullName,
        intro: "We received a request to reset your BorrowBox password.",
        action: {
            instruction:
                "Click the button below to choose a new password. The link expires in 20 minutes.",
            button: {
                color: "#4f46e5",
                text: "Reset password",
                link: passwordResetUrl,
            },
        },
        outro: "If you didn't ask for this, you can safely ignore this email.",
    },
});

const reminderMailgenContent = (
    fullName,
    transaction,
    contactName,
    isOverdue,
) => {
    const what =
        transaction.assetType === AssetTypes.ITEM
            ? (transaction.item?.name ?? "an item")
            : `${transaction.currency ?? "INR"} ${transaction.amount}`;

    const action =
        transaction.type === TransactionTypes.LEND
            ? `You lent ${what} to ${contactName}`
            : `You borrowed ${what} from ${contactName}`;

    return {
        body: {
            name: fullName,
            intro: isOverdue
                ? `${action}, and it is now overdue.`
                : `${action}, and it is due today.`,
            action: {
                instruction: "Open BorrowBox to review it:",
                button: {
                    color: "#4f46e5",
                    text: "View transaction",
                    link: `${env.clientUrl}/transactions/${transaction._id}`,
                },
            },
            outro: "Mark it as returned in BorrowBox to stop these reminders.",
        },
    };
};

export {
    sendMail,
    emailVerificationMailgenContent,
    forgotPasswordMailgenContent,
    reminderMailgenContent,
};
