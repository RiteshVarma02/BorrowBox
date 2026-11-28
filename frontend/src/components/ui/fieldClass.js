export const fieldClass = (error) =>
    `block w-full rounded-lg border bg-surface px-3 py-2 text-sm shadow-xs outline-none transition placeholder:text-stone-500 focus:ring-2 disabled:bg-stone-100 ${
        error
            ? "border-red-400 focus:border-red-500 focus:ring-red-100"
            : "border-stone-300 focus:border-brand-500 focus:ring-brand-100"
    }`;
