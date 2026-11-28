import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { contactsApi } from "./contacts.api";

export const contactKeys = {
    all: ["contacts"],
    detail: (id) => ["contacts", id],
};

export function useContacts() {
    return useQuery({ queryKey: contactKeys.all, queryFn: contactsApi.list });
}

export function useContact(id) {
    return useQuery({
        queryKey: contactKeys.detail(id),
        queryFn: () => contactsApi.getById(id),
        enabled: !!id,
    });
}

export function useCreateContact() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: contactsApi.create,
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: contactKeys.all }),
    });
}

export function useUpdateContact() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, ...payload }) => contactsApi.update(id, payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: contactKeys.all });
            queryClient.invalidateQueries({ queryKey: ["transactions"] });
        },
    });
}

export function useDeleteContact() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: contactsApi.remove,
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: contactKeys.all }),
    });
}
