import axios from "axios";

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
    withCredentials: true,
    headers: { "Content-Type": "application/json" },
});

let onAuthFailure = () => {};
export const setOnAuthFailure = (fn) => {
    onAuthFailure = fn;
};

// A 401 from these means bad credentials, not an expired session.
const NO_REFRESH_URLS = ["/auth/login", "/auth/register", "/auth/refresh"];

// Shared so concurrent 401s trigger a single refresh request.
let refreshPromise = null;

api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const original = error.config;
        const status = error.response?.status;
        const isAuthEndpoint = NO_REFRESH_URLS.some((url) =>
            original?.url?.includes(url),
        );

        if (status !== 401 || original?._retry || isAuthEndpoint) {
            return Promise.reject(error);
        }

        original._retry = true;

        try {
            refreshPromise ??= api.post("/auth/refresh").finally(() => {
                refreshPromise = null;
            });
            await refreshPromise;
            return api(original);
        } catch (refreshError) {
            onAuthFailure();
            return Promise.reject(refreshError);
        }
    },
);

// express-validator's optional() only skips undefined, so drop empty values.
export const cleanParams = (params = {}) =>
    Object.fromEntries(
        Object.entries(params).filter(
            ([, value]) =>
                value !== "" && value !== null && value !== undefined,
        ),
    );
