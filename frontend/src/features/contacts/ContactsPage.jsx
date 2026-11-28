import { useState } from "react";
import toast from "react-hot-toast";
import { useContacts, useCreateContact } from "./contacts.hooks";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import PageHeader from "../../components/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import EmptyState from "../../components/ui/EmptyState";
import ErrorMessage from "../../components/ui/ErrorMessage";
import { PageSpinner } from "../../components/ui/Spinner";
import ContactForm from "./components/ContactForm";
import ContactRow from "./components/ContactRow";

export default function ContactsPage() {
    useDocumentTitle("Contacts");
    const {
        data: contacts,
        isPending,
        isError,
        error,
        refetch,
    } = useContacts();
    const createContact = useCreateContact();

    const [isAdding, setIsAdding] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");

    const handleCreate = (values) => {
        createContact.mutate(values, {
            onSuccess: (contact) => {
                toast.success(`${contact.name} added`);
                setIsAdding(false);
                createContact.reset();
            },
        });
    };

    const closeAddForm = () => {
        setIsAdding(false);
        createContact.reset();
    };

    const query = search.trim().toLowerCase();
    const visibleContacts = (contacts ?? []).filter((c) =>
        [c.name, c.email, c.phone].some((field) =>
            field?.toLowerCase().includes(query),
        ),
    );

    return (
        <>
            <PageHeader
                title="Contacts"
                description="People you lend to and borrow from."
                actions={
                    !isAdding && (
                        <Button onClick={() => setIsAdding(true)}>
                            + Add contact
                        </Button>
                    )
                }
            />

            {isAdding && (
                <Card className="mb-6 p-5">
                    <h2 className="mb-4 text-base font-semibold text-slate-900">
                        New contact
                    </h2>
                    <ContactForm
                        onSubmit={handleCreate}
                        onCancel={closeAddForm}
                        isSubmitting={createContact.isPending}
                        error={createContact.error}
                    />
                </Card>
            )}

            {isPending && <PageSpinner />}
            {isError && <ErrorMessage error={error} onRetry={refetch} />}

            {contacts && contacts.length === 0 && !isAdding && (
                <EmptyState
                    title="No contacts yet"
                    description="Add the people you lend things to. You'll need at least one before recording a transaction."
                    action={
                        <Button onClick={() => setIsAdding(true)}>
                            Add your first contact
                        </Button>
                    }
                />
            )}

            {contacts && contacts.length > 0 && (
                <Card>
                    <div className="border-b border-slate-100 p-4">
                        <Input
                            name="search"
                            type="search"
                            placeholder={`Search ${contacts.length} contacts…`}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            aria-label="Search contacts"
                        />
                    </div>
                    {visibleContacts.length === 0 ? (
                        <p className="px-5 py-8 text-center text-sm text-slate-500">
                            No contacts match “{search}”.
                        </p>
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {visibleContacts.map((contact) => (
                                <ContactRow
                                    key={contact._id}
                                    contact={contact}
                                    isEditing={editingId === contact._id}
                                    onEdit={() => setEditingId(contact._id)}
                                    onCloseEdit={() => setEditingId(null)}
                                />
                            ))}
                        </ul>
                    )}
                </Card>
            )}
        </>
    );
}
