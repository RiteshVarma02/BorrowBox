import { useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../useAuth";
import { authApi } from "../auth.api";
import { getErrorMessage, getFieldErrors } from "../../../lib/errors";
import { formatDate } from "../../../lib/format";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import PageHeader from "../../../components/PageHeader";
import Card from "../../../components/ui/Card";
import Input from "../../../components/ui/Input";
import Button from "../../../components/ui/Button";
import ErrorMessage from "../../../components/ui/ErrorMessage";

const emptyPasswords = {
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
};

export default function SettingsPage() {
    useDocumentTitle("Settings");
    const { user } = useAuth();

    return (
        <>
            <PageHeader
                title="Settings"
                description="Your account details and security."
            />
            <div className="grid gap-6 lg:grid-cols-2">
                <Card className="p-6">
                    <h2 className="text-base font-semibold text-slate-900">
                        Profile
                    </h2>
                    <dl className="mt-4 space-y-3 text-sm">
                        <Row label="Name" value={user.fullName} />
                        <Row label="Email" value={user.email} />
                        <Row
                            label="Email status"
                            value={
                                user.isEmailVerified ? (
                                    <span className="font-medium text-emerald-700">
                                        Verified
                                    </span>
                                ) : (
                                    <span className="font-medium text-amber-700">
                                        Not verified
                                    </span>
                                )
                            }
                        />
                        <Row
                            label="Member since"
                            value={formatDate(user.createdAt)}
                        />
                    </dl>
                </Card>
                <ChangePasswordCard />
            </div>
        </>
    );
}

function Row({ label, value }) {
    return (
        <div className="flex justify-between gap-4 border-b border-slate-100 pb-3 last:border-0">
            <dt className="text-slate-500">{label}</dt>
            <dd className="text-right text-slate-900">{value}</dd>
        </div>
    );
}

function ChangePasswordCard() {
    const [form, setForm] = useState(emptyPasswords);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setFieldErrors({});
        if (form.newPassword.length < 8) {
            setFieldErrors({
                newPassword: "Password should be at least 8 characters long",
            });
            return;
        }
        if (form.newPassword !== form.confirmPassword) {
            setFieldErrors({ confirmPassword: "Passwords don't match" });
            return;
        }

        setIsSubmitting(true);
        try {
            await authApi.changePassword(form);
            toast.success("Password changed");
            setForm(emptyPasswords);
        } catch (err) {
            setError(getErrorMessage(err));
            setFieldErrors(getFieldErrors(err));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card className="p-6">
            <h2 className="text-base font-semibold text-slate-900">
                Change password
            </h2>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
                {error && <ErrorMessage error={error} />}
                <Input
                    label="Current password"
                    name="oldPassword"
                    type="password"
                    autoComplete="current-password"
                    value={form.oldPassword}
                    onChange={handleChange}
                    error={fieldErrors.oldPassword}
                    required
                />
                <Input
                    label="New password"
                    name="newPassword"
                    type="password"
                    autoComplete="new-password"
                    value={form.newPassword}
                    onChange={handleChange}
                    error={fieldErrors.newPassword}
                    required
                />
                <Input
                    label="Confirm new password"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    error={fieldErrors.confirmPassword}
                    required
                />
                <Button type="submit" isLoading={isSubmitting}>
                    Update password
                </Button>
            </form>
        </Card>
    );
}
