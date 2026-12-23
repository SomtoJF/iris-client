import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Navigate, useLocation, useOutlet } from "react-router";
import { Loader } from "lucide-react";
import { AuthShowcase } from "@/components/auth/auth-showcase";
import { IrisMark } from "@/components/redesign/ui";
import { useFetchCurrentUser } from "@/hooks/user";
import { useUserStore } from "@/zustand/userstore";

function AuthPage() {
  const outlet = useOutlet();
  // Keep the leaving form mounted until its transition completes.
  const [page] = useState(outlet);
  return page;
}

export function AuthLayout() {
  const { user, isFetching, isPending } = useFetchCurrentUser();
  const { setUser, clearUser } = useUserStore();
  const { pathname } = useLocation();
  const reduced = useReducedMotion() === true;

  useEffect(() => {
    if (isFetching) return;

    if (user) {
      setUser(user);
    } else {
      clearUser();
    }
  }, [user, isFetching, setUser, clearUser]);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="iris-redesign iris-auth grid min-h-svh bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex min-h-svh flex-col px-5 sm:px-10">
        <header className="flex h-16 shrink-0 items-center">
          <a href="https://applywithiris.com" aria-label="Iris home" className="flex items-center gap-1.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300">
            <IrisMark />
            <span className="font-title text-[18px]/5 font-bold tracking-[-0.01em] text-grey-900">iris</span>
          </a>
        </header>
        <main className="flex flex-1 items-center justify-center py-10">
          {isPending ? (
            <div role="status" aria-label="Checking session"><Loader className="size-8 text-purple-400 motion-safe:animate-spin" /></div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={pathname}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -6, transition: { duration: 0.15 } }}
                transition={{ duration: reduced ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="w-full max-w-[380px]"
              >
                <AuthPage />
              </motion.div>
            </AnimatePresence>
          )}
        </main>
        <footer className="ts-xs flex h-14 shrink-0 items-center gap-4 text-grey-400 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-purple-300">
          <span>© 2026 Iris</span>
          <a href="https://applywithiris.com/privacy" className="rounded-sm hover:text-grey-900">Privacy</a>
          <a href="https://applywithiris.com/terms" className="rounded-sm hover:text-grey-900">Terms</a>
        </footer>
      </div>
      <AuthShowcase signup={pathname === "/signup"} />
    </div>
  );
}
