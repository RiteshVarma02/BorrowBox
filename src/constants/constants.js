export const UserRolesEnum = {
    ADMIN: "admin",
    USER: "user",
};
export const availableUserRoles = Object.values(UserRolesEnum);

export const TransactionTypes = {
    LEND: "lend",
    BORROW: "borrow",
};
export const availableTransactionTypes = Object.values(TransactionTypes);

export const TransactionStatus = {
    ACTIVE: "active",
    RETURNED: "returned",
    OVERDUE: "overdue",
    CANCELLED: "cancelled",
};
export const availableTransactionStatus = Object.values(TransactionStatus);

export const AssetTypes = {
    ITEM: "item",
    MONEY: "money",
};
export const availableAssetTypes = Object.values(AssetTypes);

export const ReminderTypes = {
    DUE_DATE: "due_date",
    BEFORE_DUE: "before_due",
    OVERDUE: "overdue",
    CUSTOM: "custom",
};
export const availableReminderTypes = Object.values(ReminderTypes);

export const ReminderStatus = {
    PENDING: "pending",
    PROCESSING: "processing",
    SENT: "sent",
    FAILED: "failed",
    CANCELLED: "cancelled",
};
export const availableReminderStatus = Object.values(ReminderStatus);

export const EmailTypes = {
    VERIFICATION: "verification",
    PASSWORD_RESET: "password_reset",
    REMINDER: "reminder",
    OVERDUE: "overdue",
};
export const availableEmailTypes = Object.values(EmailTypes);
