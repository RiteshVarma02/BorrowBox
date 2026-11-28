import { api } from "../../api/axios";

export const authApi = {
    me: () => api.get("/auth/me").then((r) => r.data.data.user),

    login: (credentials) =>
        api.post("/auth/login", credentials).then((r) => r.data.data.user),

    register: (payload) =>
        api.post("/auth/register", payload).then((r) => r.data.data.user),

    logout: () => api.post("/auth/logout"),

    verifyEmail: (token) =>
        api.get(`/auth/verify-email/${token}`).then((r) => r.data.data),

    resendVerification: () =>
        api.post("/auth/resend-verification").then((r) => r.data),

    forgotPassword: (email) =>
        api.post("/auth/forgot-password", { email }).then((r) => r.data),

    resetPassword: (token, newPassword) =>
        api
            .post(`/auth/reset-password/${token}`, { newPassword })
            .then((r) => r.data),

    changePassword: ({ oldPassword, newPassword }) =>
        api
            .post("/auth/change-password", { oldPassword, newPassword })
            .then((r) => r.data),
};
