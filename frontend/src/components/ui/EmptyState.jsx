export default function EmptyState({ title, description, action }) {
    return (
        <div className="rounded-xl border border-dashed border-stone-300 bg-surface px-6 py-12 text-center">
            <h3 className="text-sm font-semibold text-stone-900">{title}</h3>
            {description && (
                <p className="mx-auto mt-1 max-w-sm text-sm text-stone-600">
                    {description}
                </p>
            )}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}
