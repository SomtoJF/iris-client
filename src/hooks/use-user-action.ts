import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/toast";
import { queryKeys } from "@/querykeyfactory";
import { ApiError } from "@/services/api";
import {
  fetchUserAction,
  submitUserAction,
  type UserActionResponse,
} from "@/services/job";

export const userActionKey = (applicationId: string | null) =>
  ["user-action", applicationId] as const;

export function useUserAction(applicationId: string | null) {
  return useQuery({
    queryKey: userActionKey(applicationId),
    queryFn: async ({ signal }) => {
      try {
        return await fetchUserAction(applicationId!, signal);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: !!applicationId,
  });
}

export function useSubmitUserAction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      applicationId,
      action,
      answers,
    }: {
      applicationId: string;
      action: UserActionResponse;
      answers: Record<string, string>;
    }) =>
      submitUserAction(applicationId, action.id, action.layout.map((item) => ({
        field_name: item.field_name,
        value: Object.hasOwn(answers, item.field_name) ? answers[item.field_name] : "",
      }))),
    onSuccess: (_, { applicationId, action }) => {
      toast.success("Action submitted");
      queryClient.setQueryData<UserActionResponse | null>(
        userActionKey(applicationId),
        (current) => current?.id === action.id ? null : current,
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobApplication.lists() });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to submit action");
    },
  });
}
