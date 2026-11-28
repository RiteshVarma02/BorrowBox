import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../features/auth/useAuth";
import Spinner from "../components/ui/Spinner";

export default function ProtectedRoute() {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    // Wait for the initial /auth/me check, or every refresh would bounce to /login.
    if (isLoading) return <Spinner fullPage />;

    if (!user) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    return <Outlet />;
}
