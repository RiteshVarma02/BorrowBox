import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { authApi } from "../auth.api";
import { useAuth } from "../useAuth";
import { getErrorMessage } from "../../../lib/errors";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import Spinner from "../../../components/ui/Spinner";
import Button from "../../../components/ui/Button";

export default function VerifyEmailPage() {
    useDocumentTitle("Verify email");
    const { token } = useParams();
    const { user, refreshUser } = useAuth();
    const [state, setState] = useState({ status: "loading", message: "" });

    useEffect(() => {
        // StrictMode runs effects twice in development; the token is single-use.
        let ignore = false;

        authApi
            .verifyEmail(token)
            .then(() => {
                if (ignore) return;
                setState({
                    status: "success",
                    message: "Your email is verified. You're all set!",
                });
                refreshUser().catch(() => {});
            })
            .catch((err) => {
                if (!ignore)
                    setState({
                        status: "error",
                        message: getErrorMessage(err),
                    });
            });

        return () => {
            ignore = true;
        };
    }, [token, refreshUser]);

    if (state.status === "loading") {
        return (
            <div className="flex flex-col items-center gap-3 py-6 text-brand-600">
                <Spinner />
                <p className="text-sm text-slate-500">Verifying your email…</p>
            </div>
        );
    }

    const ok = state.status === "success";
    return (
        <div className="text-center">
            <div
                className={`mx-auto mb-4 flex size-12 items-center justify-center rounded-full text-xl ${ok ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}
            >
                {ok ? "✓" : "!"}
            </div>
            <h1 className="text-xl font-semibold text-slate-900">
                {ok ? "Email verified" : "Verification failed"}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
                {ok
                    ? state.message
                    : `${state.message}. Links expire after 20 minutes. Log in and resend it from the banner.`}
            </p>
            <Button
                as={Link}
                to={user ? "/dashboard" : "/login"}
                className="mt-6 w-full"
            >
                {user ? "Go to dashboard" : "Go to log in"}
            </Button>
        </div>
    );
}
