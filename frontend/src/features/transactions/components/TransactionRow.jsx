import { Link } from "react-router";
import toast from "react-hot-toast";
import { useUpdateTransactionStatus } from "../transactions.hooks";
import { TransactionStatus } from "../../../lib/constants";
import { describeAsset, formatDate, isOverdue } from "../../../lib/format";
import { getErrorMessage } from "../../../lib/errors";
import Button from "../../../components/ui/Button";
import StatusBadge from "./StatusBadge";
import TypeBadge from "./TypeBadge";

export default function TransactionRow({ transaction: t }) {
    const updateStatus = useUpdateTransactionStatus();

    const markReturned = () => {
        updateStatus.mutate(
            { id: t._id, status: TransactionStatus.RETURNED },
            {
                onSuccess: () =>
                    toast.success(`${describeAsset(t)} marked as returned`),
                onError: (error) => toast.error(getErrorMessage(error)),
            },
        );
    };

    return (
        <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-6">
            <Link
                to={`/transactions/${t._id}`}
                className="group min-w-0 flex-1"
            >
                <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-medium text-stone-900 group-hover:text-brand-700">
                        {describeAsset(t)}
                    </p>
                    <TypeBadge type={t.type} />
                </div>
                <p className="mt-0.5 truncate text-xs text-stone-600">
                    {t.type === "lend" ? "to" : "from"}{" "}
                    {t.contact?.name ?? "Unknown contact"}
                    {t.notes && ` · ${t.notes}`}
                </p>
            </Link>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="text-left sm:text-right">
                    <p className="text-xs text-stone-600">Due</p>
                    <p
                        className={`text-sm ${isOverdue(t) ? "font-medium text-red-600" : "text-stone-700"}`}
                    >
                        {formatDate(t.dueDate)}
                    </p>
                </div>
                <div className="w-20 text-right">
                    <StatusBadge transaction={t} />
                </div>
                <div className="w-32 text-right">
                    {t.status === TransactionStatus.ACTIVE && (
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={markReturned}
                            isLoading={updateStatus.isPending}
                        >
                            Mark returned
                        </Button>
                    )}
                </div>
            </div>
        </li>
    );
}
