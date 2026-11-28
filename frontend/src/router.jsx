import { createBrowserRouter, Navigate } from "react-router";
import ProtectedRoute from "./routes/ProtectedRoute";
import PublicOnlyRoute from "./routes/PublicOnlyRoute";
import AuthLayout from "./layouts/AuthLayout";
import AppLayout from "./layouts/AppLayout";
import ErrorPage from "./pages/ErrorPage";
import NotFoundPage from "./pages/NotFoundPage";
import Spinner from "./components/ui/Spinner";

// Each page is its own chunk, loaded on first visit.
const page = (load) => () =>
    load().then((module) => ({ Component: module.default }));

export const router = createBrowserRouter([
    {
        errorElement: <ErrorPage />,
        hydrateFallbackElement: <Spinner fullPage />,
        children: [
            {
                element: <PublicOnlyRoute />,
                children: [
                    {
                        element: <AuthLayout />,
                        children: [
                            {
                                path: "/login",
                                lazy: page(
                                    () =>
                                        import("./features/auth/pages/LoginPage"),
                                ),
                            },
                            {
                                path: "/register",
                                lazy: page(
                                    () =>
                                        import("./features/auth/pages/RegisterPage"),
                                ),
                            },
                            {
                                path: "/forgot-password",
                                lazy: page(
                                    () =>
                                        import("./features/auth/pages/ForgotPasswordPage"),
                                ),
                            },
                        ],
                    },
                ],
            },
            {
                element: <AuthLayout />,
                children: [
                    {
                        path: "/verify-email/:token",
                        lazy: page(
                            () =>
                                import("./features/auth/pages/VerifyEmailPage"),
                        ),
                    },
                    {
                        path: "/reset-password/:token",
                        lazy: page(
                            () =>
                                import("./features/auth/pages/ResetPasswordPage"),
                        ),
                    },
                ],
            },
            {
                element: <ProtectedRoute />,
                children: [
                    {
                        element: <AppLayout />,
                        children: [
                            {
                                path: "/",
                                element: <Navigate to="/dashboard" replace />,
                            },
                            {
                                path: "/dashboard",
                                lazy: page(
                                    () =>
                                        import("./features/dashboard/DashboardPage"),
                                ),
                            },
                            {
                                path: "/contacts",
                                lazy: page(
                                    () =>
                                        import("./features/contacts/ContactsPage"),
                                ),
                            },
                            {
                                path: "/transactions",
                                lazy: page(
                                    () =>
                                        import("./features/transactions/pages/TransactionsPage"),
                                ),
                            },
                            {
                                path: "/transactions/new",
                                lazy: page(
                                    () =>
                                        import("./features/transactions/pages/NewTransactionPage"),
                                ),
                            },
                            {
                                path: "/transactions/:transactionId",
                                lazy: page(
                                    () =>
                                        import("./features/transactions/pages/TransactionDetailPage"),
                                ),
                            },
                            {
                                path: "/transactions/:transactionId/edit",
                                lazy: page(
                                    () =>
                                        import("./features/transactions/pages/EditTransactionPage"),
                                ),
                            },
                            {
                                path: "/settings",
                                lazy: page(
                                    () =>
                                        import("./features/auth/pages/SettingsPage"),
                                ),
                            },
                        ],
                    },
                ],
            },
            { path: "*", element: <NotFoundPage /> },
        ],
    },
]);
