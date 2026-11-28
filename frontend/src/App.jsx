import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { RouterProvider } from "react-router/dom";
import { Toaster } from "react-hot-toast";
import { queryClient } from "./lib/queryClient";
import { AuthProvider } from "./features/auth/AuthContext.jsx";
import { router } from "./router";

export default function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <RouterProvider router={router} />
                <Toaster
                    position="top-right"
                    toastOptions={{
                        duration: 3000,
                        style: {
                            background: "var(--color-surface)",
                            color: "var(--color-stone-900)",
                            border: "1px solid var(--color-stone-200)",
                        },
                        success: {
                            iconTheme: {
                                primary: "var(--color-brand-600)",
                                secondary: "var(--color-surface)",
                            },
                        },
                    }}
                />
            </AuthProvider>
            <ReactQueryDevtools initialIsOpen={false} />
        </QueryClientProvider>
    );
}
