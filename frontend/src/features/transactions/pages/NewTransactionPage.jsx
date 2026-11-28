import { useNavigate, useSearchParams } from "react-router";
import toast from "react-hot-toast";
import { useCreateTransaction } from "../transactions.hooks";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import PageHeader from "../../../components/PageHeader";
import Card from "../../../components/ui/Card";
import TransactionForm from "../components/TransactionForm";

export default function NewTransactionPage() {
    useDocumentTitle("New transaction");
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const createTransaction = useCreateTransaction();

    const handleSubmit = (payload) => {
        createTransaction.mutate(payload, {
            onSuccess: (transaction) => {
                toast.success("Transaction saved");
                navigate(`/transactions/${transaction._id}`, { replace: true });
            },
        });
    };

    return (
        <div className="mx-auto max-w-2xl">
            <PageHeader
                title="New transaction"
                description="Record something you lent or borrowed."
            />
            <Card className="p-6">
                <TransactionForm
                    initialValues={{
                        contactId: searchParams.get("contactId") ?? "",
                    }}
                    onSubmit={handleSubmit}
                    isSubmitting={createTransaction.isPending}
                    error={createTransaction.error}
                    submitLabel="Save transaction"
                />
            </Card>
        </div>
    );
}
