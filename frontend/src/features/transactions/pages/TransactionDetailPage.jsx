import { Link, useNavigate, useParams } from "react-router";
import toast from "react-hot-toast";
import {
    useDeleteTransaction,
    useTransaction,
    useUpdateTransactionStatus,
} from "../transactions.hooks";
import {
    AssetTypes,
    TransactionStatus,
    TransactionTypes,
} from "../../../lib/constants";
import {
    describeAsset,
    describeDirection,
    formatDate,
    isOverdue,
} from "../../../lib/format";
import { getErrorMessage } from "../../../lib/errors";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import ErrorMessage from "../../../components/ui/ErrorMessage";
import { PageSpinner } from "../../../components/ui/Spinner";
import StatusBadge from "../components/StatusBadge";

export default function TransactionDetailPage() {
    const { transactionId } = useParams();
    const navigate = useNavigate();
    const {
        data: t,
        isPending,
        isError,
        error,
        refetch,
    } = useTransaction(transactionId);
    const updateStatus = useUpdateTransactionStatus();
    const deleteTransaction = useDeleteTransaction();
    useDocumentTitle(t ? describeAsset(t) : "Transaction");

    const changeStatus = (status, successMessage) => {
        updateStatus.mutate(
            { id: transactionId, status },
            {
                onSuccess: () => toast.success(successMessage),
                onError: (err) => toast.error(getErrorMessage(err)),
            },
        );
    };

    const handleDelete = () => {
        if (!window.confirm("Delete this transaction permanently?")) return;
        deleteTransaction.mutate(transactionId, {
            onSuccess: () => {
                toast.success("Transaction deleted");
                navigate("/transactions", { replace: true });
            },
            onError: (err) => toast.error(getErrorMessage(err)),
        });
    };

    if (isPending) return <PageSpinner />;
    if (isError) {
        return (
            <div className="mx-auto max-w-2xl space-y-4">
                <ErrorMessage
                    error={error}
                    onRetry={
                        error?.response?.status >= 500 ? refetch : undefined
                    }
                />
                <Link
                    to="/transactions"
                    className="text-sm font-medium text-brand-600 hover:text-brand-700"
                >
                    ← All transactions
                </Link>
            </div>
        );
    }

    const isActive = t.status === TransactionStatus.ACTIVE;
    const isItem = t.assetType === AssetTypes.ITEM;

    return (
        <div className="mx-auto max-w-2xl">
            <Link
                to="/transactions"
                className="text-sm font-medium text-brand-600 hover:text-brand-700"
            >
                ← All transactions
            </Link>

            <Card className="mt-4">
                <div className="flex flex-col gap-4 border-b border-slate-100 p-6 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <p className="text-sm text-slate-500">
                            {describeDirection(t)}
                        </p>
                        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                            {describeAsset(t)}
                        </h1>
                        {isOverdue(t) && (
                            <p className="mt-1 text-sm font-medium text-red-600">
                                Overdue since {formatDate(t.dueDate)}
                            </p>
                        )}
                    </div>
                    <StatusBadge transaction={t} />
                </div>

                <dl className="grid gap-x-6 gap-y-4 p-6 text-sm sm:grid-cols-2">
                    <Detail
                        label="Contact"
                        value={t.contact?.name}
                        sub={[t.contact?.email, t.contact?.phone]
                            .filter(Boolean)
                            .join(" · ")}
                    />
                    <Detail
                        label="Type"
                        value={
                            t.type === TransactionTypes.LEND
                                ? "You lent"
                                : "You borrowed"
                        }
                    />
                    {isItem && (
                        <Detail
                            label="Description"
                            value={t.item?.description || "—"}
                        />
                    )}
                    {!isItem && <Detail label="Currency" value={t.currency} />}
                    <Detail
                        label="Date"
                        value={formatDate(t.transactionDate)}
                    />
                    <Detail label="Due" value={formatDate(t.dueDate)} />
                    {t.returnedAt && (
                        <Detail
                            label="Returned on"
                            value={formatDate(t.returnedAt)}
                        />
                    )}
                    <Detail
                        label="Reminder emails"
                        value={
                            t.reminderSent || t.overdueReminderSent
                                ? "Sent"
                                : "Not sent yet"
                        }
                    />
                    <div className="sm:col-span-2">
                        <Detail label="Notes" value={t.notes || "—"} />
                    </div>
                </dl>

                <div className="flex flex-wrap gap-2 border-t border-slate-100 p-6">
                    {isActive && (
                        <>
                            <Button
                                onClick={() =>
                                    changeStatus(
                                        TransactionStatus.RETURNED,
                                        "Marked as returned",
                                    )
                                }
                                isLoading={updateStatus.isPending}
                            >
                                Mark returned
                            </Button>
                            <Button
                                as={Link}
                                to={`/transactions/${t._id}/edit`}
                                variant="secondary"
                            >
                                Edit
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() =>
                                    changeStatus(
                                        TransactionStatus.CANCELLED,
                                        "Transaction cancelled",
                                    )
                                }
                                disabled={updateStatus.isPending}
                            >
                                Cancel transaction
                            </Button>
                        </>
                    )}
                    {t.status === TransactionStatus.CANCELLED && (
                        <Button
                            variant="secondary"
                            onClick={() =>
                                changeStatus(
                                    TransactionStatus.ACTIVE,
                                    "Transaction reactivated",
                                )
                            }
                            isLoading={updateStatus.isPending}
                        >
                            Reactivate
                        </Button>
                    )}
                    <Button
                        variant="danger"
                        className="sm:ml-auto"
                        onClick={handleDelete}
                        isLoading={deleteTransaction.isPending}
                    >
                        Delete
                    </Button>
                </div>
            </Card>
        </div>
    );
}

function Detail({ label, value, sub }) {
    return (
        <div>
            <dt className="text-slate-500">{label}</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
                {value ?? "—"}
            </dd>
            {sub && <dd className="text-xs text-slate-500">{sub}</dd>}
        </div>
    );
}
