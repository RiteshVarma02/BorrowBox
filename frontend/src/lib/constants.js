export const TransactionTypes = { LEND: "lend", BORROW: "borrow" };
export const AssetTypes = { ITEM: "item", MONEY: "money" };
export const TransactionStatus = {
    ACTIVE: "active",
    RETURNED: "returned",
    OVERDUE: "overdue",
    CANCELLED: "cancelled",
};

export const typeOptions = [
    { value: TransactionTypes.LEND, label: "Lent" },
    { value: TransactionTypes.BORROW, label: "Borrowed" },
];

export const assetTypeOptions = [
    { value: AssetTypes.ITEM, label: "Item" },
    { value: AssetTypes.MONEY, label: "Money" },
];

export const statusOptions = [
    { value: TransactionStatus.ACTIVE, label: "Active" },
    { value: TransactionStatus.RETURNED, label: "Returned" },
    { value: TransactionStatus.CANCELLED, label: "Cancelled" },
];

export const PAGE_SIZE = 10;
