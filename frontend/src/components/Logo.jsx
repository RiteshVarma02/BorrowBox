export default function Logo({ className = "" }) {
    return (
        <span
            className={`inline-flex items-center gap-2 font-semibold tracking-tight text-slate-900 ${className}`}
        >
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-6 text-brand-600"
                aria-hidden="true"
            >
                <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" strokeLinejoin="round" />
                <path d="m3 8 9 5 9-5M12 13v8" strokeLinejoin="round" />
            </svg>
            BorrowBox
        </span>
    );
}
