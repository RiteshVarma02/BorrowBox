import Mailgen from "mailgen";
import nodemailer from "nodemailer";
import { TransactionTypes, AssetTypes } from "../constants/constants.js";

const sendMail = async (options) => {
    const mailGenerator = new Mailgen({
        theme: "default",
        product: {
            name: "Borrow Box",
            link: `https://localhost:${process.env.PORT || 3000}`,
        },
    });

    const emailHtml = mailGenerator.generate(options.mailgenContent);
    const emailTextual = mailGenerator.generatePlaintext(
        options.mailgenContent,
    );

    let transporter = nodemailer.createTransport({
        host: process.env.MAILTRAP_SMTP_HOST,
        port: process.env.MAILTRAP_SMTP_PORT,
        auth: {
            user: process.env.MAILTRAP_SMTP_USER,
            pass: process.env.MAILTRAP_SMTP_PASS,
        },
    });

    const mail = {
        from: "mail.borrowbox@example.com",
        to: options.email,
        subject: options.subject,
        text: emailTextual,
        html: emailHtml,
    };

    try {
        await transporter.sendMail(mail);
        return true;
    } catch (error) {
        console.error(
            "Email service failed siliently. Make sure that you have provided your MAILTRAP credentials in the .env file",
        );
        console.error("Error: ", error);
        return false;
    }
};

const emailVerificationMailgenContent = (fullName, verificationUrl) => {
    return {
        body: {
            name: fullName,
            intro: "Welcome to BorrowBox!\n We are excited to have you onboard!",
            action: {
                instruction:
                    "To verify your email, please click the following button.",
                button: {
                    color: "#19bb5f",
                    text: "Verify Email",
                    link: verificationUrl,
                },
            },
            outro: "Need Help, or have questions? Just reply to this email, we would love to help.",
        },
    };
};

const forgotpasswordMailgenContent = (fullName, passwordResetUrl) => {
    return {
        body: {
            name: fullName,
            intro: "We got a request to reset the password of your account",
            action: {
                instruction:
                    "To reset your password, click on the following button or link",
                button: {
                    color: "#0909c9cc",
                    text: "Reset Password",
                    link: passwordResetUrl,
                },
            },
            outro: "Need Help, or have questions? Just reply to this email, we would love to help.",
        },
    };
};

const reminderMailgenContent = (
    fullName,
    transaction,
    contactName,
    isOverdue,
) => {
    const what =
        transaction.assetType === AssetTypes.ITEM
            ? (transaction.item?.name ?? "an item")
            : transaction.amount != null
              ? `${transaction.currency ?? "INR"} ${transaction.amount}`
              : "an amount";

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
            outro: "Once it is returned, mark it as returned in BorrowBox so you stop getting reminders.",
        },
    };
};

export {
    sendMail,
    emailVerificationMailgenContent,
    forgotpasswordMailgenContent,
    reminderMailgenContent,
};
