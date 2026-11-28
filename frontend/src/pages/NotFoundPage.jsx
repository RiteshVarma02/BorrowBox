import { Link } from "react-router";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import Button from "../components/ui/Button";

export default function NotFoundPage() {
    useDocumentTitle("Page not found");
    return (
        <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
            <p className="text-sm font-semibold text-brand-600">404</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">
                Page not found
            </h1>
            <p className="mt-2 text-sm text-stone-600">
                This page doesn't exist, or it was moved.
            </p>
            <Button as={Link} to="/" className="mt-6">
                Go home
            </Button>
        </div>
    );
}
