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
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
                <h2 className="text-base font-semibold text-stone-900">
                    {title}
                </h2>
                {footer}
            </div>

            {transactions.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-stone-600">
                    {emptyText}
                </p>
            ) : (
                <ul className="divide-y divide-stone-100">
                    {transactions.map((t) => (
                        <li key={t._id}>
                            <Link
                                to={`/transactions/${t._id}`}
                                className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-stone-50"
                            >
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-stone-900">
                                        {describeAsset(t)}
                                    </p>
                                    <p className="truncate text-xs text-stone-600">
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
