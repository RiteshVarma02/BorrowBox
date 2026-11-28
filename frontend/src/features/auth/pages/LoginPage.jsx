import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "../useAuth";
import { getErrorMessage, getFieldErrors } from "../../../lib/errors";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import Input from "../../../components/ui/Input";
import Button from "../../../components/ui/Button";
import ErrorMessage from "../../../components/ui/ErrorMessage";

export default function LoginPage() {
    useDocumentTitle("Log in");
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const from = location.state?.from;
    const redirectTo = from
        ? `${from.pathname}${from.search ?? ""}`
        : "/dashboard";

    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setFieldErrors({});
        setIsSubmitting(true);
        try {
            await login(form);
            navigate(redirectTo, { replace: true });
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
                Welcome back
            </h1>
            <p className="mt-1 text-sm text-slate-500">
                Log in to see what's out on loan.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {error && <ErrorMessage error={error} />}

                <Input
                    label="Email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={handleChange}
                    error={fieldErrors.email}
                    required
                />
                <Input
                    label="Password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    value={form.password}
                    onChange={handleChange}
                    error={fieldErrors.password}
                    required
                />

                <div className="flex justify-end">
                    <Link
                        to="/forgot-password"
                        className="text-sm font-medium text-brand-600 hover:text-brand-700"
                    >
                        Forgot password?
                    </Link>
                </div>

                <Button
                    type="submit"
                    className="w-full"
                    isLoading={isSubmitting}
                >
                    {isSubmitting ? "Logging in…" : "Log in"}
                </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
                New here?{" "}
                <Link
                    to="/register"
                    className="font-medium text-brand-600 hover:text-brand-700"
                >
                    Create an account
                </Link>
            </p>
        </>
    );
}
