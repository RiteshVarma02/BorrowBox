import { Link } from "react-router";
import Card from "../../../components/ui/Card";
import StatusBadge from "../../transactions/components/StatusBadge";
import {
    describeAsset,
    describeDirection,
    formatDate,
} from "../../../lib/format";

export default function TransactionMiniList({
    title,
    transactions,
    emptyText,
    footer,
}) {
    return (
        <Card>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h2 className="text-base font-semibold text-slate-900">
                    {title}
                </h2>
                {footer}
            </div>

            {transactions.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">
                    {emptyText}
                </p>
            ) : (
                <ul className="divide-y divide-slate-100">
                    {transactions.map((t) => (
                        <li key={t._id}>
                            <Link
                                to={`/transactions/${t._id}`}
                                className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-slate-50"
                            >
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-slate-900">
                                        {describeAsset(t)}
                                    </p>
                                    <p className="truncate text-xs text-slate-500">
                                        {describeDirection(t)} · due{" "}
                                        {formatDate(t.dueDate)}
                                    </p>
                                </div>
                                <StatusBadge transaction={t} />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}
