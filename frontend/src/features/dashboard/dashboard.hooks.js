import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "./dashboard.api";

export const dashboardKeys = {
    all: ["dashboard"],
};

export function useDashboard() {
    return useQuery({
        queryKey: dashboardKeys.all,
        queryFn: dashboardApi.get,
    });
}
