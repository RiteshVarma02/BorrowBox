export default function SegmentedControl({
    label,
    value,
    onChange,
    options,
    disabled = false,
}) {
    return (
        <div>
            {label && (
                <span className="mb-1.5 block text-sm font-medium text-stone-700">
                    {label}
                </span>
            )}
            <div
                role="radiogroup"
                aria-label={label}
                className="inline-flex rounded-lg bg-stone-100 p-1"
            >
                {options.map((option) => {
                    const selected = option.value === value;
                    return (
                        <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            disabled={disabled}
                            onClick={() => onChange(option.value)}
                            className={`rounded-md px-4 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed ${
                                selected
                                    ? "bg-surface text-stone-900 shadow-sm"
                                    : "text-stone-600 hover:text-stone-800 disabled:hover:text-stone-600"
                            }`}
                        >
                            {option.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
