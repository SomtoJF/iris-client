import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Navigate, Outlet, useLocation } from "react-router";
import { toast } from "sonner";
import { CheckFill, Loading, Logout } from "@/components/redesign/icons";
import { Btn, IrisMark } from "@/components/redesign/ui";
import { useEndSession } from "@/hooks/end-session";
import { useFetchCurrentUser } from "@/hooks/user";
import { resetFerno } from "@/lib/ferno";
import { cn } from "@/lib/utils";
import { ApiError } from "@/services/api";
import { logout } from "@/services/auth";

const STEPS = ["Resume", "Profile"] as const;

export function OnboardingLayout() {
  const { user, error, isPending } = useFetchCurrentUser();
  const { pathname } = useLocation();
  if (isPending) {
    return <div className="iris-redesign grid min-h-svh place-items-center bg-white"><OnboardingLoading label="Checking session" /></div>;
  }
  if (!user || (error instanceof ApiError && error.status === 401)) {
    return <Navigate to="/login" replace />;
  }
  if (pathname === "/onboarding/application" && !user.isResumeOnboardingComplete) {
    return <Navigate to="/onboarding/resume" replace />;
  }
  return <Outlet />;
}

export function OnboardingLoading({ label }: { label: string }) {
  return (
    <div role="status" className="ts-sm flex items-center gap-2 text-grey-500">
      <Loading aria-hidden className="size-5 text-purple-400 motion-safe:animate-spin" />
      {label}
    </div>
  );
}

function OnboardingHeader() {
  const endSession = useEndSession();
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await logout();
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) {
        toast.error(error instanceof Error ? error.message : "Failed to log out");
        setSigningOut(false);
        return;
      }
      resetFerno();
    }
    await endSession();
  }

  return (
    <header className="mx-auto flex h-16 w-full max-w-[1200px] shrink-0 items-center justify-between px-5 sm:px-8">
      <span className="flex items-center gap-1.5">
        <IrisMark />
        <span className="font-title text-[18px]/5 font-bold tracking-[-0.01em] text-grey-900">iris</span>
      </span>
      <Btn variant="ghost" onClick={() => void handleLogout()} disabled={signingOut}>
        <Logout aria-hidden />{signingOut ? "Logging out" : "Log out"}
      </Btn>
    </header>
  );
}

function OnboardingTrack({ step }: { step: (typeof STEPS)[number] }) {
  const active = STEPS.indexOf(step);
  return (
    <ol className="flex items-center gap-2" aria-label={`Step ${active + 1} of ${STEPS.length}`}>
      {STEPS.map((label, index) => (
        <li key={label} aria-current={index === active ? "step" : undefined} className="flex min-w-0 flex-1 flex-col gap-2">
          <div className={cn("h-1 rounded-full", index <= active ? "bg-purple-400" : "bg-grey-50")} />
          <span className={cn("ts-xs flex items-center gap-1", index === active ? "text-grey-900" : index < active ? "text-grey-500" : "text-grey-400")}>
            {index < active && <CheckFill aria-hidden className="size-3.5 text-purple-400" />}
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function OnboardingFrame({ step, title, lead, children, actions }: {
  step: (typeof STEPS)[number];
  title: string;
  lead: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <div className="iris-redesign flex min-h-svh flex-col bg-white">
      <OnboardingHeader />
      <main className="mx-auto w-full max-w-[640px] flex-1 px-5 pb-16 pt-8 sm:pt-12">
        <OnboardingTrack step={step} />
        <motion.div initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }} className="mt-10">
          <h1 className="font-title text-[28px]/[34px] font-semibold tracking-[-0.03em] text-grey-900">{title}</h1>
          <p className="ts-sm mt-1.5 max-w-[520px] font-normal text-grey-500">{lead}</p>
          <div className="mt-8">{children}</div>
        </motion.div>
      </main>
      {actions && (
        <footer className="sticky bottom-0 z-10 border-t border-grey-50 bg-white/90 backdrop-blur">
          <div className="mx-auto flex min-h-16 w-full max-w-[640px] items-center justify-between gap-3 px-5 py-2">{actions}</div>
        </footer>
      )}
    </div>
  );
}
