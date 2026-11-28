import { useState } from "react";
import { getFieldErrors } from "../../../lib/errors";
import Input, { Textarea } from "../../../components/ui/Input";
import Button from "../../../components/ui/Button";
import ErrorMessage from "../../../components/ui/ErrorMessage";

export default function ContactForm({
    initialValues,
    onSubmit,
    onCancel,
    isSubmitting = false,
    error = null,
    submitLabel = "Add contact",
}) {
    const [form, setForm] = useState({
        name: initialValues?.name ?? "",
        email: initialValues?.email ?? "",
        phone: initialValues?.phone ?? "",
        notes: initialValues?.notes ?? "",
    });
    const fieldErrors = getFieldErrors(error);

    const handleChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit({ ...form, name: form.name.trim() });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && <ErrorMessage error={error} />}
            <div className="grid gap-4 sm:grid-cols-3">
                <Input
                    label="Name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    error={fieldErrors.name}
                    required
                    autoFocus
                />
                <Input
                    label="Email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    error={fieldErrors.email}
                    placeholder="Optional"
                />
                <Input
                    label="Phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    error={fieldErrors.phone}
                    placeholder="Optional"
                />
            </div>
            <Textarea
                label="Notes"
                name="notes"
                rows={2}
                value={form.notes}
                onChange={handleChange}
                error={fieldErrors.notes}
                placeholder="e.g. Classmate from college"
            />
            <div className="flex gap-2">
                <Button
                    type="submit"
                    isLoading={isSubmitting}
                    disabled={!form.name.trim()}
                >
                    {submitLabel}
                </Button>
                {onCancel && (
                    <Button type="button" variant="ghost" onClick={onCancel}>
                        Cancel
                    </Button>
                )}
            </div>
        </form>
    );
}
