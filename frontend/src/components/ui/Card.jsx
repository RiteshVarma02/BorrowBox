export default function Card({ className = "", children }) {
    return (
        <div
            className={`rounded-xl border border-stone-200 bg-surface shadow-xs ${className}`}
        >
            {children}
        </div>
    );
}
