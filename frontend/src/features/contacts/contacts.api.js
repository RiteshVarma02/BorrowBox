import { api, cleanParams } from "../../api/axios";

export const contactsApi = {
    list: () => api.get("/contacts").then((r) => r.data.data),

    getById: (id) => api.get(`/contacts/${id}`).then((r) => r.data.data),

    create: (payload) =>
        api.post("/contacts", cleanParams(payload)).then((r) => r.data.data),

    update: (id, payload) =>
        api
            .patch(`/contacts/${id}`, cleanParams(payload))
            .then((r) => r.data.data),

    remove: (id) => api.delete(`/contacts/${id}`),
};
