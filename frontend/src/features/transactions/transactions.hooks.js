import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { transactionsApi } from "./transactions.api";
import { dashboardKeys } from "../dashboard/dashboard.hooks";

export const transactionKeys = {
    all: ["transactions"],
    lists: () => ["transactions", "list"],
    list: (filters) => ["transactions", "list", filters],
    detail: (id) => ["transactions", "detail", id],
};

export function useTransactions(filters) {
    return useQuery({
        queryKey: transactionKeys.list(filters),
        queryFn: () => transactionsApi.list(filters),
        placeholderData: keepPreviousData,
    });
}

export function useTransaction(id) {
    return useQuery({
        queryKey: transactionKeys.detail(id),
        queryFn: () => transactionsApi.getById(id),
        enabled: !!id,
    });
}

function useInvalidateTransactionData() {
    const queryClient = useQueryClient();
    return () => {
        queryClient.invalidateQueries({ queryKey: transactionKeys.all });
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
    };
}

export function useCreateTransaction() {
    const invalidate = useInvalidateTransactionData();
    return useMutation({
        mutationFn: transactionsApi.create,
        onSuccess: invalidate,
    });
}

export function useUpdateTransaction() {
    const invalidate = useInvalidateTransactionData();
    return useMutation({
        mutationFn: ({ id, ...payload }) => transactionsApi.update(id, payload),
        onSuccess: invalidate,
    });
}

export function useUpdateTransactionStatus() {
    const invalidate = useInvalidateTransactionData();
    return useMutation({
        mutationFn: ({ id, status }) =>
            transactionsApi.updateStatus(id, status),
        onSuccess: invalidate,
    });
}

export function useDeleteTransaction() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: transactionsApi.remove,
        onSuccess: (_response, id) => {
            queryClient.removeQueries({ queryKey: transactionKeys.detail(id) });
            queryClient.invalidateQueries({
                queryKey: transactionKeys.lists(),
            });
            queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
        },
    });
}
