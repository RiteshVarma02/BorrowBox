import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useContacts } from "../../contacts/contacts.hooks";
import {
    AssetTypes,
    TransactionTypes,
    assetTypeOptions,
    typeOptions,
} from "../../../lib/constants";
import { toDateInputValue } from "../../../lib/format";
import { getFieldErrors } from "../../../lib/errors";
import Input, { Textarea } from "../../../components/ui/Input";
import Select from "../../../components/ui/Select";
import SegmentedControl from "../../../components/ui/SegmentedControl";
import Button from "../../../components/ui/Button";
import ErrorMessage from "../../../components/ui/ErrorMessage";
import EmptyState from "../../../components/ui/EmptyState";
import { PageSpinner } from "../../../components/ui/Spinner";

const today = () => new Date().toISOString().slice(0, 10);

function toFormState(t = {}) {
    return {
        contactId: t.contact?._id ?? t.contactId ?? "",
        type: t.type ?? TransactionTypes.LEND,
        assetType: t.assetType ?? AssetTypes.ITEM,
        itemName: t.item?.name ?? "",
        itemDescription: t.item?.description ?? "",
        amount: t.amount ?? "",
        currency: t.currency ?? "INR",
        transactionDate: toDateInputValue(t.transactionDate) || today(),
        dueDate: toDateInputValue(t.dueDate),
        notes: t.notes ?? "",
    };
}

function buildPayload(form, isEdit) {
    const payload = {
        contactId: form.contactId,
        type: form.type,
        assetType: form.assetType,
        dueDate: form.dueDate || undefined,
        notes: form.notes.trim(),
    };
    if (!isEdit) payload.transactionDate = form.transactionDate || undefined;

    if (form.assetType === AssetTypes.ITEM) {
        payload.item = {
            name: form.itemName.trim(),
            description: form.itemDescription.trim() || undefined,
        };
    } else {
        payload.amount = Number(form.amount);
        payload.currency = form.currency.trim().toUpperCase() || "INR";
    }
    return payload;
}

function validate(form) {
    const errors = {};
    if (!form.contactId) errors.contactId = "Choose who this is with";
    if (form.assetType === AssetTypes.ITEM && !form.itemName.trim())
        errors["item.name"] = "What's the item?";
    if (form.assetType === AssetTypes.MONEY && !(Number(form.amount) > 0))
        errors.amount = "Amount must be greater than 0";
    if (
        form.dueDate &&
        form.transactionDate &&
        form.dueDate < form.transactionDate
    )
        errors.dueDate = "Due date can't be before the transaction date";
    return errors;
}

export default function TransactionForm({
    initialValues,
    onSubmit,
    isSubmitting = false,
    error = null,
    submitLabel = "Save",
    mode = "create",
}) {
    const isEdit = mode === "edit";
    const navigate = useNavigate();
    const { data: contacts, isPending: contactsLoading } = useContacts();
    const [form, setForm] = useState(() => toFormState(initialValues));
    const [localErrors, setLocalErrors] = useState({});

    const fieldErrors = { ...getFieldErrors(error), ...localErrors };

    const setField = (name, value) =>
        setForm((prev) => ({ ...prev, [name]: value }));
    const handleChange = (e) => setField(e.target.name, e.target.value);

    const handleSubmit = (e) => {
        e.preventDefault();
        const errors = validate(form);
        setLocalErrors(errors);
        if (Object.keys(errors).length > 0) return;
        onSubmit(buildPayload(form, isEdit));
    };

    if (contactsLoading) return <PageSpinner />;

    if (!contacts?.length) {
        return (
            <EmptyState
                title="Add a contact first"
                description="Every transaction is with someone. Create a contact, then come back."
                action={
                    <Button as={Link} to="/contacts">
                        Go to contacts
                    </Button>
                }
            />
        );
    }

    const isItem = form.assetType === AssetTypes.ITEM;

    return (
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {error && <ErrorMessage error={error} />}

            <div className="flex flex-wrap gap-6">
                <SegmentedControl
                    label="I…"
                    value={form.type}
                    onChange={(v) => setField("type", v)}
                    options={typeOptions}
                />
                <SegmentedControl
                    label="What"
                    value={form.assetType}
                    onChange={(v) => setField("assetType", v)}
                    options={assetTypeOptions}
                    disabled={isEdit}
                />
            </div>

            <Select
                label={
                    form.type === TransactionTypes.LEND
                        ? "Lent to"
                        : "Borrowed from"
                }
                name="contactId"
                placeholder="Choose a contact"
                options={contacts.map((c) => ({ value: c._id, label: c.name }))}
                value={form.contactId}
                onChange={handleChange}
                error={fieldErrors.contactId}
                hint={
                    <Link
                        to="/contacts"
                        className="text-brand-600 hover:underline"
                    >
                        Someone new? Add a contact
                    </Link>
                }
            />

            {isItem ? (
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                        label="Item"
                        name="itemName"
                        placeholder="e.g. Geometry box"
                        value={form.itemName}
                        onChange={handleChange}
                        error={fieldErrors["item.name"]}
                    />
                    <Input
                        label="Description"
                        name="itemDescription"
                        placeholder="Optional"
                        value={form.itemDescription}
                        onChange={handleChange}
                        error={fieldErrors["item.description"]}
                    />
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
                    <Input
                        label="Amount"
                        name="amount"
                        type="number"
                        inputMode="decimal"
                        min="0.01"
                        step="0.01"
                        placeholder="500"
                        value={form.amount}
                        onChange={handleChange}
                        error={fieldErrors.amount}
                    />
                    <Input
                        label="Currency"
                        name="currency"
                        maxLength={3}
                        value={form.currency}
                        onChange={handleChange}
                        error={fieldErrors.currency}
                        hint="ISO code"
                    />
                </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
                {!isEdit && (
                    <Input
                        label="Date"
                        name="transactionDate"
                        type="date"
                        max={today()}
                        value={form.transactionDate}
                        onChange={handleChange}
                        error={fieldErrors.transactionDate}
                    />
                )}
                <Input
                    label="Due date"
                    name="dueDate"
                    type="date"
                    value={form.dueDate}
                    onChange={handleChange}
                    error={fieldErrors.dueDate}
                    hint={
                        !isEdit ? "Leave empty for 7 days from now" : undefined
                    }
                />
            </div>

            <Textarea
                label="Notes"
                name="notes"
                placeholder="Optional"
                value={form.notes}
                onChange={handleChange}
                error={fieldErrors.notes}
            />

            <div className="flex gap-2">
                <Button type="submit" isLoading={isSubmitting}>
                    {submitLabel}
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    onClick={() => navigate(-1)}
                >
                    Cancel
                </Button>
            </div>
        </form>
    );
}
