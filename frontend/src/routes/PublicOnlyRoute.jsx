import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../features/auth/useAuth";
import Spinner from "../components/ui/Spinner";

export default function PublicOnlyRoute() {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) return <Spinner fullPage />;

    if (user) {
        const from = location.state?.from;
        const destination = from
            ? `${from.pathname}${from.search ?? ""}`
            : "/dashboard";
        return <Navigate to={destination} replace />;
    }

    return <Outlet />;
}
