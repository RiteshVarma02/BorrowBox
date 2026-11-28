import { useState } from "react";
import { Link } from "react-router";
import { authApi } from "../auth.api";
import { getErrorMessage, getFieldErrors } from "../../../lib/errors";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import Input from "../../../components/ui/Input";
import Button from "../../../components/ui/Button";
import ErrorMessage from "../../../components/ui/ErrorMessage";

export default function ForgotPasswordPage() {
    useDocumentTitle("Forgot password");
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSent, setIsSent] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setFieldErrors({});
        setIsSubmitting(true);
        try {
            await authApi.forgotPassword(email);
            setIsSent(true);
        } catch (err) {
            setError(getErrorMessage(err));
            setFieldErrors(getFieldErrors(err));
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isSent) {
        return (
            <div className="text-center">
                <h1 className="text-xl font-semibold text-slate-900">
                    Check your email
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                    If{" "}
                    <span className="font-medium text-slate-900">{email}</span>{" "}
                    has an account, a reset link is on its way. The link expires
                    in 20 minutes.
                </p>
                <Button
                    as={Link}
                    to="/login"
                    variant="secondary"
                    className="mt-6 w-full"
                >
                    Back to log in
                </Button>
            </div>
        );
    }

    return (
        <>
            <h1 className="text-xl font-semibold text-slate-900">
                Forgot your password?
            </h1>
            <p className="mt-1 text-sm text-slate-500">
                Enter your email and we'll send you a reset link.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {error && <ErrorMessage error={error} />}
                <Input
                    label="Email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={fieldErrors.email}
                    required
                />
                <Button
                    type="submit"
                    className="w-full"
                    isLoading={isSubmitting}
                >
                    Send reset link
                </Button>
            </form>

            <p className="mt-6 text-center text-sm">
                <Link
                    to="/login"
                    className="font-medium text-brand-600 hover:text-brand-700"
                >
                    ← Back to log in
                </Link>
            </p>
        </>
    );
}
