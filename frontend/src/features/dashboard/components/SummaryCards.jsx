import { Link } from "react-router";
import { formatMoney } from "../../../lib/format";

export default function SummaryCards({ summary }) {
    const cards = [
        {
            label: "Active",
            value: summary.totalActive,
            to: "/transactions?status=active",
        },
        {
            label: "Overdue",
            value: summary.totalOverdue,
            to: "/transactions?overdue=true",
            alert: summary.totalOverdue > 0,
        },
        {
            label: "Returned",
            value: summary.totalReturned,
            to: "/transactions?status=returned",
        },
        {
            label: "Money lent",
            value: formatMoney(summary.moneyLent),
            to: "/transactions?type=lend&assetType=money&status=active",
        },
        {
            label: "Money borrowed",
            value: formatMoney(summary.moneyBorrowed),
            to: "/transactions?type=borrow&assetType=money&status=active",
        },
    ];

    return (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {cards.map((card) => (
                <Link
                    key={card.label}
                    to={card.to}
                    className="group rounded-xl border border-stone-200 bg-surface p-4 shadow-xs transition hover:border-brand-500 hover:shadow-sm"
                >
                    <p className="text-sm text-stone-600 group-hover:text-stone-700">
                        {card.label}
                    </p>
                    <p
                        className={`mt-1 text-2xl font-semibold tracking-tight ${card.alert ? "text-red-600" : "text-stone-900"}`}
                    >
                        {card.value}
                    </p>
                </Link>
            ))}
        </div>
    );
}
