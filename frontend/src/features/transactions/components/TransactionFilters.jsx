import { useEffect, useState } from "react";
import { useDebounce } from "../../../hooks/useDebounce";
import {
    assetTypeOptions,
    statusOptions,
    typeOptions,
} from "../../../lib/constants";
import Input from "../../../components/ui/Input";
import Select from "../../../components/ui/Select";
import Button from "../../../components/ui/Button";

export default function TransactionFilters({
    filters,
    contacts = [],
    onChange,
    onClear,
    hasActiveFilters,
}) {
    const [searchText, setSearchText] = useState(filters.search);
    const debouncedSearch = useDebounce(searchText, 400);

    useEffect(() => {
        if (debouncedSearch !== filters.search)
            onChange("search", debouncedSearch);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch]);

    const handleClear = () => {
        setSearchText("");
        onClear();
    };

    const contactOptions = contacts.map((c) => ({
        value: c._id,
        label: c.name,
    }));
    const isOverdue = filters.overdue === "true";

    return (
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-6">
            <Input
                name="search"
                type="search"
                placeholder="Search item or notes…"
                aria-label="Search transactions"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="sm:col-span-2"
            />
            <Select
                name="status"
                aria-label="Status"
                placeholder="All statuses"
                options={statusOptions}
                value={isOverdue ? "" : filters.status}
                onChange={(e) => onChange("status", e.target.value)}
                disabled={isOverdue}
            />
            <Select
                name="type"
                aria-label="Type"
                placeholder="Lent & borrowed"
                options={typeOptions}
                value={filters.type}
                onChange={(e) => onChange("type", e.target.value)}
            />
            <Select
                name="assetType"
                aria-label="Asset type"
                placeholder="Items & money"
                options={assetTypeOptions}
                value={filters.assetType}
                onChange={(e) => onChange("assetType", e.target.value)}
            />
            <Select
                name="contactId"
                aria-label="Contact"
                placeholder="All contacts"
                options={contactOptions}
                value={filters.contactId}
                onChange={(e) => onChange("contactId", e.target.value)}
            />

            <div className="flex items-center justify-between gap-3 sm:col-span-2 lg:col-span-6">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                    <input
                        type="checkbox"
                        className="size-4 rounded border-slate-300 accent-brand-600"
                        checked={isOverdue}
                        onChange={(e) =>
                            onChange("overdue", e.target.checked ? "true" : "")
                        }
                    />
                    Overdue only
                </label>
                {hasActiveFilters && (
                    <Button variant="ghost" size="sm" onClick={handleClear}>
                        Clear filters
                    </Button>
                )}
            </div>
        </div>
    );
}
