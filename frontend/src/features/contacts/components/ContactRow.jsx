import { Link } from "react-router";
import toast from "react-hot-toast";
import { useDeleteContact, useUpdateContact } from "../contacts.hooks";
import { getErrorMessage } from "../../../lib/errors";
import Button from "../../../components/ui/Button";
import ContactForm from "./ContactForm";

export default function ContactRow({
    contact,
    isEditing,
    onEdit,
    onCloseEdit,
}) {
    const updateContact = useUpdateContact();
    const deleteContact = useDeleteContact();

    const handleUpdate = (values) => {
        updateContact.mutate(
            { id: contact._id, ...values },
            {
                onSuccess: () => {
                    toast.success("Contact updated");
                    onCloseEdit();
                },
            },
        );
    };

    const handleDelete = () => {
        if (!window.confirm(`Delete ${contact.name}? This can't be undone.`))
            return;
        deleteContact.mutate(contact._id, {
            onSuccess: () => toast.success(`${contact.name} deleted`),
            onError: (error) => toast.error(getErrorMessage(error)),
        });
    };

    if (isEditing) {
        return (
            <li className="bg-stone-50 px-5 py-4">
                <ContactForm
                    initialValues={contact}
                    onSubmit={handleUpdate}
                    onCancel={onCloseEdit}
                    isSubmitting={updateContact.isPending}
                    error={updateContact.error}
                    submitLabel="Save changes"
                />
            </li>
        );
    }

    const initials = contact.name
        .split(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    return (
        <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
                    {initials}
                </span>
                <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-stone-900">
                        {contact.name}
                    </p>
                    <p className="truncate text-xs text-stone-600">
                        {[contact.email, contact.phone]
                            .filter(Boolean)
                            .join(" · ") || "No contact details"}
                    </p>
                    {contact.notes && (
                        <p className="mt-0.5 truncate text-xs text-stone-500">
                            {contact.notes}
                        </p>
                    )}
                </div>
            </div>
            <div className="flex shrink-0 gap-1">
                <Button
                    as={Link}
                    to={`/transactions?contactId=${contact._id}`}
                    variant="ghost"
                    size="sm"
                >
                    Transactions
                </Button>
                <Button variant="ghost" size="sm" onClick={onEdit}>
                    Edit
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={handleDelete}
                    isLoading={deleteContact.isPending}
                >
                    Delete
                </Button>
            </div>
        </li>
    );
}
