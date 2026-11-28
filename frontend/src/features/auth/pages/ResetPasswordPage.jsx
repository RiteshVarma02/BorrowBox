import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import toast from "react-hot-toast";
import { authApi } from "../auth.api";
import { getErrorMessage, getFieldErrors } from "../../../lib/errors";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import Input from "../../../components/ui/Input";
import Button from "../../../components/ui/Button";
import ErrorMessage from "../../../components/ui/ErrorMessage";

export default function ResetPasswordPage() {
    useDocumentTitle("Reset password");
    const { token } = useParams();
    const navigate = useNavigate();
    const [form, setForm] = useState({ newPassword: "", confirmPassword: "" });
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
            await authApi.resetPassword(token, form.newPassword);
            toast.success(
                "Password reset. Please log in with your new password.",
            );
            navigate("/login", { replace: true });
        } catch (err) {
            setError(getErrorMessage(err));
            setFieldErrors(getFieldErrors(err));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <>
            <h1 className="text-xl font-semibold text-slate-900">
                Choose a new password
            </h1>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {error && <ErrorMessage error={error} />}
                <Input
                    label="New password"
                    name="newPassword"
                    type="password"
                    autoComplete="new-password"
                    value={form.newPassword}
                    onChange={handleChange}
                    error={fieldErrors.newPassword}
                    hint="At least 8 characters"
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
                <Button
                    type="submit"
                    className="w-full"
                    isLoading={isSubmitting}
                >
                    Reset password
                </Button>
            </form>

            <p className="mt-6 text-center text-sm">
                <Link
                    to="/forgot-password"
                    className="font-medium text-brand-600 hover:text-brand-700"
                >
                    Link expired? Request a new one
                </Link>
            </p>
        </>
    );
}
