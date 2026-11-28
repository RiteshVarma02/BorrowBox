import Spinner from "./Spinner";

const variants = {
    primary:
        "bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline-brand-600",
    secondary:
        "bg-surface text-stone-700 ring-1 ring-inset ring-stone-300 hover:bg-stone-50",
    danger: "bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600",
    ghost: "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
};

const sizes = {
    sm: "px-2.5 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
};

export default function Button({
    as: Component = "button",
    variant = "primary",
    size = "md",
    isLoading = false,
    className = "",
    children,
    disabled,
    ...props
}) {
    return (
        <Component
            className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
            {...props}
            disabled={
                Component === "button" ? disabled || isLoading : undefined
            }
        >
            {isLoading && <Spinner size="sm" />}
            {children}
        </Component>
    );
}
