import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import toast from "react-hot-toast";
import { useAuth } from "../features/auth/useAuth";
import { authApi } from "../features/auth/auth.api";
import { getErrorMessage } from "../lib/errors";
import Logo from "../components/Logo";
import Button from "../components/ui/Button";

const navLinks = [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/transactions", label: "Transactions" },
    { to: "/contacts", label: "Contacts" },
    { to: "/settings", label: "Settings" },
];

const linkClass = ({ isActive }) =>
    `shrink-0 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        isActive
            ? "bg-brand-50 text-brand-700"
            : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
    }`;

export default function AppLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = async () => {
        setIsLoggingOut(true);
        await logout();
        navigate("/login", { replace: true });
    };

    return (
        <div className="min-h-screen">
            <header className="sticky top-0 z-10 border-b border-stone-200 bg-surface/90 backdrop-blur">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
                    <NavLink to="/dashboard">
                        <Logo />
                    </NavLink>

                    <nav className="hidden gap-1 md:flex">
                        {navLinks.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                className={linkClass}
                            >
                                {link.label}
                            </NavLink>
                        ))}
                    </nav>

                    <div className="flex items-center gap-3">
                        <span className="hidden text-sm text-stone-600 sm:inline">
                            {user?.fullName}
                        </span>
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={handleLogout}
                            isLoading={isLoggingOut}
                        >
                            Log out
                        </Button>
                    </div>
                </div>

                <nav className="flex gap-1 overflow-x-auto border-t border-stone-100 px-4 py-2 md:hidden">
                    {navLinks.map((link) => (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            className={linkClass}
                        >
                            {link.label}
                        </NavLink>
                    ))}
                </nav>
            </header>

            {user && !user.isEmailVerified && <VerifyEmailBanner />}

            <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
                <Outlet />
            </main>
        </div>
    );
}

function VerifyEmailBanner() {
    const [isSending, setIsSending] = useState(false);

    const resend = async () => {
        setIsSending(true);
        try {
            await authApi.resendVerification();
            toast.success("Verification email sent. Check your inbox.");
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setIsSending(false);
        }
    };

    return (
        <div className="border-b border-amber-200 bg-amber-50">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm text-amber-800 sm:px-6">
                <span>Please verify your email to get due-date reminders.</span>
                <button
                    type="button"
                    onClick={resend}
                    disabled={isSending}
                    className="font-medium underline underline-offset-2 hover:text-amber-900 disabled:opacity-50"
                >
                    {isSending ? "Sending…" : "Resend email"}
                </button>
            </div>
        </div>
    );
}
