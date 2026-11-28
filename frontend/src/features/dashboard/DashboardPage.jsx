import { Link } from "react-router";
import { useDashboard } from "./dashboard.hooks";
import { useAuth } from "../auth/useAuth";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import PageHeader from "../../components/PageHeader";
import Button from "../../components/ui/Button";
import ErrorMessage from "../../components/ui/ErrorMessage";
import { PageSpinner } from "../../components/ui/Spinner";
import SummaryCards from "./components/SummaryCards";
import TransactionMiniList from "./components/TransactionMiniList";

export default function DashboardPage() {
    useDocumentTitle("Dashboard");
    const { user } = useAuth();
    const { data, isPending, isError, error, refetch } = useDashboard();

    const firstName = user?.fullName?.split(" ")[0];

    return (
        <>
            <PageHeader
                title={firstName ? `Hi, ${firstName}` : "Dashboard"}
                description="Here's what's out on loan right now."
                actions={
                    <Button as={Link} to="/transactions/new">
                        + New transaction
                    </Button>
                }
            />

            {isPending && <PageSpinner />}
            {isError && <ErrorMessage error={error} onRetry={refetch} />}

            {data && (
                <div className="space-y-8">
                    <SummaryCards summary={data.summary} />

                    <div className="grid gap-6 lg:grid-cols-2">
                        <TransactionMiniList
                            title="Due today"
                            transactions={data.dueToday}
                            emptyText="Nothing is due today 🎉"
                        />
                        <TransactionMiniList
                            title="Recent activity"
                            transactions={data.recentTransactions}
                            emptyText="No transactions yet. Record your first one!"
                            footer={
                                <Link
                                    to="/transactions"
                                    className="text-sm font-medium text-brand-600 hover:text-brand-700"
                                >
                                    View all →
                                </Link>
                            }
                        />
                    </div>
                </div>
            )}
        </>
    );
}
