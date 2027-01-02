import { useCallback, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRealtimeEvents } from "@/context/RealTimeEventContext";
import { queryKeys } from "@/querykeyfactory";
import { fetchApplicationDetails } from "@/services/job";

export function useApplicationDetails(id: string) {
  const queryClient = useQueryClient();
  const { addEventListener, isConnected } = useRealtimeEvents();
  const details = useQuery({
    queryKey: queryKeys.jobApplication.detail(id),
    queryFn: ({ signal }) => fetchApplicationDetails(id, signal),
  });

  const refresh = useCallback(async () => {
    const queryKey = queryKeys.jobApplication.detail(id);
    await queryClient.cancelQueries({ queryKey, exact: true });
    await queryClient.invalidateQueries({ queryKey, exact: true });
  }, [id, queryClient]);

  useEffect(() => {
    const onUpdate = (data: { id: string }) => {
      if (data?.id === id) void refresh();
    };
    const unsubscribeCompany = addEventListener(
      "APPLICATION_COMPANY_UPDATED",
      onUpdate,
    );
    const unsubscribeDetails = addEventListener(
      ["APPLICATION_DETAILS_UPDATED", "APPLICATION_SUCCESSFUL", "APPLICATION_FAILED", "APPLICATION_HALTED", "APPLICATION_CANCELLED"],
      onUpdate,
    );
    const unsubscribeBlocked = addEventListener("USER_ACTION_REQUIRED", (data) => {
      if (data?.application_id === id) void refresh();
    });
    return () => {
      unsubscribeCompany();
      unsubscribeDetails();
      unsubscribeBlocked();
    };
  }, [addEventListener, id, refresh]);

  useEffect(() => {
    if (isConnected) void refresh();
  }, [isConnected, refresh]);

  return details;
}
