import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { queryKeys } from "@/querykeyfactory";
import { useUserStore } from "@/zustand/userstore";

export function useEndSession() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const clearUser = useUserStore((state) => state.clearUser);

  return async function endSession() {
    await client.cancelQueries();
    clearUser();
    client.setQueryData(queryKeys.user.current, null);
    const [userKey] = queryKeys.user.current;
    client.removeQueries({ predicate: (query) => query.queryKey[0] !== userKey });
    navigate("/login", { replace: true });
  };
}
