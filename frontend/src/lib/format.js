import { AssetTypes, TransactionStatus, TransactionTypes } from "./constants";

export function formatDate(value) {
    if (!value) return "—";
    return new Date(value).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

export function formatMoney(amount, currency = "INR") {
    try {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency,
        }).format(amount ?? 0);
    } catch {
        return `${currency} ${amount ?? 0}`;
    }
}

export function toDateInputValue(value) {
    return value ? new Date(value).toISOString().slice(0, 10) : "";
}

const startOfToday = () => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
};

// Mirrors the backend: overdue = still active and due before today.
export function isOverdue(transaction) {
    return (
        transaction?.status === TransactionStatus.ACTIVE &&
        !!transaction.dueDate &&
        new Date(transaction.dueDate) < startOfToday()
    );
}

export function describeAsset(transaction) {
    return transaction.assetType === AssetTypes.ITEM
        ? (transaction.item?.name ?? "Item")
        : formatMoney(transaction.amount, transaction.currency);
}

export function describeDirection(transaction) {
    const name = transaction.contact?.name ?? "someone";
    return transaction.type === TransactionTypes.LEND
        ? `Lent to ${name}`
        : `Borrowed from ${name}`;
}

// Today in the user's own timezone, as YYYY-MM-DD (toISOString would give UTC)
export function todayInputValue() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
