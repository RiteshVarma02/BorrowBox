import { Link, useRouteError } from "react-router";
import Button from "../components/ui/Button";

export default function ErrorPage() {
    const error = useRouteError();
    console.error(error);

    return (
        <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Something went wrong
            </h1>
            <p className="mt-2 max-w-md text-sm text-slate-500">
                An unexpected error happened. Try reloading the page. If it
                keeps happening, check the browser console.
            </p>
            {import.meta.env.DEV && error?.message && (
                <pre className="mt-4 max-w-xl overflow-auto rounded-lg bg-slate-900 p-4 text-left text-xs text-slate-100">
                    {error.message}
                </pre>
            )}
            <div className="mt-6 flex gap-2">
                <Button onClick={() => window.location.reload()}>Reload</Button>
                <Button as={Link} to="/" variant="secondary">
                    Go home
                </Button>
            </div>
        </div>
    );
}
