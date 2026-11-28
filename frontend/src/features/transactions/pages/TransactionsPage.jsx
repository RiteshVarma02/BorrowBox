import { Link, useSearchParams } from "react-router";
import { useTransactions } from "../transactions.hooks";
import { useContacts } from "../../contacts/contacts.hooks";
import { PAGE_SIZE } from "../../../lib/constants";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import PageHeader from "../../../components/PageHeader";
import Pagination from "../../../components/Pagination";
import Card from "../../../components/ui/Card";
import Button from "../../../components/ui/Button";
import EmptyState from "../../../components/ui/EmptyState";
import ErrorMessage from "../../../components/ui/ErrorMessage";
import { PageSpinner } from "../../../components/ui/Spinner";
import TransactionFilters from "../components/TransactionFilters";
import TransactionRow from "../components/TransactionRow";

const FILTER_KEYS = [
    "status",
    "type",
    "assetType",
    "contactId",
    "search",
    "overdue",
];

export default function TransactionsPage() {
    useDocumentTitle("Transactions");
    const [searchParams, setSearchParams] = useSearchParams();
    const { data: contacts } = useContacts();

    const filters = {
        page: Number(searchParams.get("page") ?? 1),
        limit: PAGE_SIZE,
        ...Object.fromEntries(
            FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? ""]),
        ),
    };

    const { data, isPending, isError, error, refetch, isPlaceholderData } =
        useTransactions(filters);

    const setFilter = (key, value) => {
        const next = new URLSearchParams(searchParams);
        if (value) next.set(key, value);
        else next.delete(key);
        if (key !== "page") next.delete("page");
        setSearchParams(next);
    };

    const clearFilters = () => setSearchParams({});
    const hasActiveFilters = FILTER_KEYS.some((key) => searchParams.get(key));

    const transactions = data?.data ?? [];
    const pagination = data?.pagination;

    return (
        <>
            <PageHeader
                title="Transactions"
                description="Everything you've lent and borrowed."
                actions={
                    <Button as={Link} to="/transactions/new">
                        + New transaction
                    </Button>
                }
            />

            <Card>
                <TransactionFilters
                    filters={filters}
                    contacts={contacts}
                    onChange={setFilter}
                    onClear={clearFilters}
                    hasActiveFilters={hasActiveFilters}
                />

                {isPending && <PageSpinner />}
                {isError && (
                    <ErrorMessage
                        error={error}
                        onRetry={refetch}
                        className="m-4"
                    />
                )}

                {data && transactions.length === 0 && (
                    <div className="p-4">
                        {hasActiveFilters ? (
                            <EmptyState
                                title="No matches"
                                description="No transactions match these filters."
                                action={
                                    <Button
                                        variant="secondary"
                                        onClick={clearFilters}
                                    >
                                        Clear filters
                                    </Button>
                                }
                            />
                        ) : (
                            <EmptyState
                                title="No transactions yet"
                                description="Record the first thing you've lent or borrowed."
                                action={
                                    <Button as={Link} to="/transactions/new">
                                        New transaction
                                    </Button>
                                }
                            />
                        )}
                    </div>
                )}

                {transactions.length > 0 && (
                    <ul
                        className={`divide-y divide-stone-100 transition-opacity ${isPlaceholderData ? "opacity-60" : ""}`}
                    >
                        {transactions.map((t) => (
                            <TransactionRow key={t._id} transaction={t} />
                        ))}
                    </ul>
                )}

                {pagination && (
                    <div className="border-t border-stone-100 px-5 pb-4">
                        <Pagination
                            page={pagination.page}
                            totalPages={pagination.totalPages}
                            total={pagination.total}
                            onPageChange={(page) =>
                                setFilter("page", String(page))
                            }
                            disabled={isPlaceholderData}
                        />
                    </div>
                )}
            </Card>
        </>
    );
}
