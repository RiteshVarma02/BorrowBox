import { Link, Outlet } from "react-router";
import Logo from "../components/Logo";

export default function AuthLayout() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-brand-50 to-slate-50 px-4 py-12">
            <Link to="/" className="mb-8">
                <Logo className="text-xl" />
            </Link>
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <Outlet />
            </div>
            <p className="mt-8 text-center text-xs text-slate-400">
                Track what you lend and borrow.
            </p>
        </div>
    );
}
