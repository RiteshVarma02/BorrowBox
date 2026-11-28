import { FieldWrapper } from "./Input";
import { fieldClass } from "./fieldClass";

export default function Select({
    label,
    error,
    hint,
    id,
    name,
    options = [],
    placeholder,
    className = "",
    ...props
}) {
    const selectId = id ?? name;
    return (
        <FieldWrapper
            label={label}
            htmlFor={selectId}
            error={error}
            hint={hint}
            className={className}
        >
            <select
                id={selectId}
                name={name}
                aria-invalid={!!error}
                className={fieldClass(error)}
                {...props}
            >
                {placeholder !== undefined && (
                    <option value="">{placeholder}</option>
                )}
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </FieldWrapper>
    );
}
