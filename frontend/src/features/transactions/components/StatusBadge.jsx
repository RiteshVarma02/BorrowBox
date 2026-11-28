import { isOverdue } from "../../../lib/format";

const styles = {
    active: "bg-blue-50 text-blue-700 ring-blue-200",
    overdue: "bg-red-50 text-red-700 ring-red-200",
    returned: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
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
