const sizes = { sm: "size-4 border-2", md: "size-8 border-[3px]" };

export default function Spinner({ size = "md", fullPage = false }) {
    const spinner = (
        <span
            role="status"
            aria-label="Loading"
            className={`inline-block animate-spin rounded-full border-current border-t-transparent ${sizes[size]}`}
        />
    );

    if (fullPage) {
        return (
            <div className="flex min-h-screen items-center justify-center text-brand-600">
                {spinner}
            </div>
        );
    }
    return spinner;
}

export function PageSpinner() {
    return (
        <div className="flex justify-center py-16 text-brand-600">
            <Spinner />
        </div>
    );
}
