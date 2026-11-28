export default function EmptyState({ title, description, action }) {
    return (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
            {description && (
                <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                    {description}
                </p>
            )}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}
