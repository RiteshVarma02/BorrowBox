import { useState } from "react";
import { Link } from "react-router";
import { authApi } from "../auth.api";
import { getErrorMessage, getFieldErrors } from "../../../lib/errors";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import Input from "../../../components/ui/Input";
import Button from "../../../components/ui/Button";
import ErrorMessage from "../../../components/ui/ErrorMessage";

const initialForm = {
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
};

export default function RegisterPage() {
    useDocumentTitle("Create account");
    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [registeredEmail, setRegisteredEmail] = useState(null);
    const [emailFailed, setEmailFailed] = useState(false);

    const handleChange = (e) =>
        setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setFieldErrors({});

        if (form.password.length < 8) {
            setFieldErrors({
                password: "Password should be at least 8 characters long",
            });
            return;
        }
        if (form.password !== form.confirmPassword) {
            setFieldErrors({ confirmPassword: "Passwords don't match" });
            return;
        }

        setIsSubmitting(true);
        try {
            const { fullName, email, password } = form;
            const { emailSent } = await authApi.register({
                fullName,
                email,
                password,
            });
            setEmailFailed(!emailSent);
            setRegisteredEmail(email);
        } catch (err) {
            setError(getErrorMessage(err));
            setFieldErrors(getFieldErrors(err));
        } finally {
            setIsSubmitting(false);
        }
    };

    if (registeredEmail) {
        return (
            <div className="text-center">
                <h1 className="text-xl font-semibold text-stone-900">
                    {emailFailed ? "Account created" : "Check your inbox"}
                </h1>
                <p className="mt-2 text-sm text-stone-600">
                    {emailFailed
                        ? "We couldn't send the verification email to"
                        : "We sent a verification link to"}{" "}
                    <span className="font-medium text-stone-900">
                        {registeredEmail}
                    </span>
                    {emailFailed
                        ? ". Log in and use “Resend email” to try again."
                        : ". You can log in now and verify later."}
                </p>
                <Button as={Link} to="/login" className="mt-6 w-full">
                    Go to log in
                </Button>
            </div>
        );
    }

    return (
        <>
            <h1 className="text-xl font-semibold text-stone-900">
                Create your account
            </h1>
            <p className="mt-1 text-sm text-stone-600">
                Never forget who has your stuff again.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {error && <ErrorMessage error={error} />}

                <Input
                    label="Full name"
                    name="fullName"
                    autoComplete="name"
                    value={form.fullName}
                    onChange={handleChange}
                    error={fieldErrors.fullName}
                    required
                />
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
                    autoComplete="new-password"
                    value={form.password}
                    onChange={handleChange}
                    error={fieldErrors.password}
                    hint="At least 8 characters"
                    required
                />
                <Input
                    label="Confirm password"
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
                    Create account
                </Button>
            </form>

            <p className="mt-6 text-center text-sm text-stone-600">
                Already have an account?{" "}
                <Link
                    to="/login"
                    className="font-medium text-brand-600 hover:text-brand-700"
                >
                    Log in
                </Link>
            </p>
        </>
    );
}
