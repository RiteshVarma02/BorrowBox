import { api, cleanParams } from "../../api/axios";

export const transactionsApi = {
    list: (filters) =>
        api
            .get("/transactions", { params: cleanParams(filters) })
            .then((r) => r.data.data),

    getById: (id) => api.get(`/transactions/${id}`).then((r) => r.data.data),

    create: (payload) =>
        api.post("/transactions", payload).then((r) => r.data.data),

    update: (id, payload) =>
        api.patch(`/transactions/${id}`, payload).then((r) => r.data.data),

    remove: (id) => api.delete(`/transactions/${id}`),

    updateStatus: (id, transactionStatus) =>
        api
            .patch(`/transactions/${id}/updatestatus`, { transactionStatus })
            .then((r) => r.data.data),
};
