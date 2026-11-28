import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./authContext";
import { authApi } from "./auth.api";
import { setOnAuthFailure } from "../../api/axios";
import { queryClient } from "../../lib/queryClient";

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        setOnAuthFailure(() => {
            setUser(null);
            queryClient.clear();
        });

        let ignore = false;
        authApi
            .me()
            .then((me) => !ignore && setUser(me))
            .catch(() => !ignore && setUser(null))
            .finally(() => !ignore && setIsLoading(false));

        return () => {
            ignore = true;
        };
    }, []);

    const login = useCallback(async (credentials) => {
        const loggedInUser = await authApi.login(credentials);
        setUser(loggedInUser);
        return loggedInUser;
    }, []);

    const logout = useCallback(async () => {
        try {
            await authApi.logout();
        } finally {
            setUser(null);
            queryClient.clear();
        }
    }, []);

    const refreshUser = useCallback(async () => {
        const me = await authApi.me();
        setUser(me);
        return me;
    }, []);

    const value = useMemo(
        () => ({
            user,
            isLoading,
            isAuthenticated: !!user,
            login,
            logout,
            refreshUser,
        }),
        [user, isLoading, login, logout, refreshUser],
    );

    return (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
}
