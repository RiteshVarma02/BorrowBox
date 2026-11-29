import Mailgen from "mailgen";
import { env } from "../config/env.js";
import { AssetTypes, TransactionTypes } from "../constants/constants.js";

const mailGenerator = new Mailgen({
    theme: "default",
    product: { name: "BorrowBox", link: env.clientUrl },
});

const BREVO_SEND_URL = "https://api.brevo.com/v3/smtp/email";
const REQUEST_TIMEOUT_MS = 10_000;

// Brevo wants { name, email }; MAIL_FROM is "Name <email>" or just "email".
const parseSender = (value = "") => {
    // Hosting dashboards keep surrounding quotes literally, so strip them
    const cleaned = value.trim().replace(/^["']|["']$/g, "");
    const match = cleaned.match(/^(.*?)\s*<([^<>]+)>$/);

    if (!match) return { name: "BorrowBox", email: cleaned };
    return {
        name: match[1].replace(/["']/g, "").trim() || "BorrowBox",
        email: match[2].trim(),
    };
};

const sender = parseSender(env.mail.from);
const isMailConfigured = Boolean(env.mail.apiKey && sender.email);

if (!isMailConfigured) {
    console.warn(
        "SMTP_API_KEY or MAIL_FROM is not set: emails will be skipped",
    );
}

// Sends one transactional email through Brevo's REST API (HTTPS, port 443).
// Returns true when Brevo accepted it.
// Never throws: a mail outage must not break the request that triggered it.
const sendMail = async ({ email, subject, mailgenContent }) => {
    if (!isMailConfigured) return false;

    try {
        const response = await fetch(BREVO_SEND_URL, {
            method: "POST",
            headers: {
                "api-key": env.mail.apiKey,
                "content-type": "application/json",
                accept: "application/json",
            },
            body: JSON.stringify({
                sender,
                to: [{ email }],
                subject,
                htmlContent: mailGenerator.generate(mailgenContent),
                textContent: mailGenerator.generatePlaintext(mailgenContent),
            }),
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });

        // fetch does not throw on 4xx/5xx, so check the status ourselves
        if (!response.ok) {
            const detail = await response.text();
            console.error(
                `Email "${subject}" rejected by Brevo (${response.status}): ${detail}`,
            );
            return false;
        }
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
                color: "#2d6a5f",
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
                color: "#2d6a5f",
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
                    color: "#2d6a5f",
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
