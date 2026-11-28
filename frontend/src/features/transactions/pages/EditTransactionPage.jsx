import { Link, useNavigate, useParams } from "react-router";
import toast from "react-hot-toast";
import { useTransaction, useUpdateTransaction } from "../transactions.hooks";
import { TransactionStatus } from "../../../lib/constants";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import PageHeader from "../../../components/PageHeader";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import EmptyState from "../../../components/ui/EmptyState";
import ErrorMessage from "../../../components/ui/ErrorMessage";
import { PageSpinner } from "../../../components/ui/Spinner";
import TransactionForm from "../components/TransactionForm";

export default function EditTransactionPage() {
    useDocumentTitle("Edit transaction");
    const { transactionId } = useParams();
    const navigate = useNavigate();
    const {
        data: transaction,
        isPending,
        isError,
        error,
        refetch,
    } = useTransaction(transactionId);
    const updateTransaction = useUpdateTransaction();

    const handleSubmit = (payload) => {
        updateTransaction.mutate(
            { id: transactionId, ...payload },
            {
                onSuccess: () => {
                    toast.success("Changes saved");
                    navigate(`/transactions/${transactionId}`, {
                        replace: true,
                    });
                },
            },
        );
    };

    return (
        <div className="mx-auto max-w-2xl">
            <PageHeader title="Edit transaction" />
            {isPending && <PageSpinner />}
            {isError && <ErrorMessage error={error} onRetry={refetch} />}

            {transaction &&
                transaction.status === TransactionStatus.RETURNED && (
                    <EmptyState
                        title="This transaction is returned"
                        description="Returned transactions can't be edited."
                        action={
                            <Button
                                as={Link}
                                to={`/transactions/${transactionId}`}
                                variant="secondary"
                            >
                                Back
                            </Button>
                        }
                    />
                )}

            {transaction &&
                transaction.status !== TransactionStatus.RETURNED && (
                    <Card className="p-6">
                        <TransactionForm
                            mode="edit"
                            initialValues={transaction}
                            onSubmit={handleSubmit}
                            isSubmitting={updateTransaction.isPending}
                            error={updateTransaction.error}
                            submitLabel="Save changes"
                        />
                    </Card>
                )}
        </div>
    );
}
