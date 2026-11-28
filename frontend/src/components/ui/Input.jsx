import { fieldClass } from "./fieldClass";

export function FieldWrapper({
    label,
    htmlFor,
    error,
    hint,
    className = "",
    children,
}) {
    return (
        <div className={className}>
            {label && (
                <label
                    htmlFor={htmlFor}
                    className="mb-1.5 block text-sm font-medium text-stone-700"
                >
                    {label}
                </label>
            )}
            {children}
            {error ? (
                <p className="mt-1 text-xs text-red-600">{error}</p>
            ) : (
                hint && <p className="mt-1 text-xs text-stone-600">{hint}</p>
            )}
        </div>
    );
}

export default function Input({
    label,
    error,
    hint,
    id,
    name,
    className = "",
    ...props
}) {
    const inputId = id ?? name;
    return (
        <FieldWrapper
            label={label}
            htmlFor={inputId}
            error={error}
            hint={hint}
            className={className}
        >
            <input
                id={inputId}
                name={name}
                aria-invalid={!!error}
                className={fieldClass(error)}
                {...props}
            />
        </FieldWrapper>
    );
}

export function Textarea({
    label,
    error,
    hint,
    id,
    name,
    className = "",
    rows = 3,
    ...props
}) {
    const inputId = id ?? name;
    return (
        <FieldWrapper
            label={label}
            htmlFor={inputId}
            error={error}
            hint={hint}
            className={className}
        >
            <textarea
                id={inputId}
                name={name}
                rows={rows}
                aria-invalid={!!error}
                className={fieldClass(error)}
                {...props}
            />
        </FieldWrapper>
    );
}
