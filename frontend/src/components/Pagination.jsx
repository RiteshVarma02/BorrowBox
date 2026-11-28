import Button from "./ui/Button";

export default function Pagination({
    page,
    totalPages,
    total,
    onPageChange,
    disabled = false,
}) {
    if (totalPages <= 1) return null;

    return (
        <nav
            aria-label="Pagination"
            className="flex items-center justify-between gap-4 pt-4"
        >
            <p className="text-sm text-slate-500">
                Page <span className="font-medium text-slate-900">{page}</span>{" "}
                of{" "}
                <span className="font-medium text-slate-900">{totalPages}</span>
                {total !== undefined && (
                    <span className="hidden sm:inline"> · {total} total</span>
                )}
            </p>
            <div className="flex gap-2">
                <Button
                    variant="secondary"
                    size="sm"
                    disabled={disabled || page <= 1}
                    onClick={() => onPageChange(page - 1)}
                >
                    Previous
                </Button>
                <Button
                    variant="secondary"
                    size="sm"
                    disabled={disabled || page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                >
                    Next
                </Button>
            </div>
        </nav>
    );
}
