import { isOverdue } from "../../../lib/format";

const styles = {
    active: "bg-amber-50 text-amber-800 ring-amber-200",
    overdue: "bg-red-50 text-red-700 ring-red-200",
    returned: "bg-brand-50 text-brand-700 ring-brand-100",
    cancelled: "bg-stone-100 text-stone-600 ring-stone-200",
};

const labels = {
    active: "Active",
    overdue: "Overdue",
    returned: "Returned",
    cancelled: "Cancelled",
};

export default function StatusBadge({ transaction }) {
    const status = isOverdue(transaction) ? "overdue" : transaction.status;
    return (
        <span
            className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${styles[status] ?? styles.cancelled}`}
        >
            {labels[status] ?? status}
        </span>
    );
}
