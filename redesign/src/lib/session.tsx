import { useQuery } from "@tanstack/react-query";
import { Navigate, Outlet } from "react-router";
import { api, ApiError } from "./api";
import { Mark } from "@/ui";

export function useMe() {
  return useQuery({ queryKey: ["me"], queryFn: api.me, retry: false, staleTime: 30_000 });
}

export function FullScreenLoader() {
  return (
    <div className="grid min-h-svh place-items-center" aria-busy aria-label="Loading">
      <Mark className="size-9 animate-pulse" />
    </div>
  );
}

/** Where a signed-in user belongs, given how far through onboarding they are. */
export function homeFor(u: { isResumeOnboardingComplete: boolean; isOnboardingComplete: boolean }) {
  if (!u.isResumeOnboardingComplete) return "/onboarding/resume";
  if (!u.isOnboardingComplete) return "/onboarding/application";
  return "/dashboard";
}

/** App pages: signed in and fully onboarded. */
export function RequireApp() {
  const { data, isPending, error } = useMe();
  if (isPending) return <FullScreenLoader />;
  if (error instanceof ApiError && error.status === 401) return <Navigate to="/login" replace />;
  if (!data) return <Navigate to="/login" replace />;
  const home = homeFor(data);
  if (home !== "/dashboard") return <Navigate to={home} replace />;
  return <Outlet />;
}

/** Onboarding pages: signed in, still onboarding. Each step only shows when it's the current one. */
export function RequireOnboarding() {
  const { data, isPending } = useMe();
  if (isPending) return <FullScreenLoader />;
  if (!data) return <Navigate to="/login" replace />;
  const home = homeFor(data);
  if (home === "/dashboard") return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
