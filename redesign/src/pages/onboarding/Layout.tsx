import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft } from "@/ui/icons";
import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import { api } from "@/lib/api";
import { cn, IconButton, Wordmark } from "@/ui";
import { BuildPill } from "@/pages/marketing/sections";

/** The Figma "Workspace setup · 2 of 3" pattern: back, title, lead, and a quiet step count. */
export function OnboardingFrame({ step, total, title, lead, onBack, children, wide }:
  { step: number; total: number; title: string; lead: string; onBack?: () => void; children: ReactNode; wide?: boolean }) {
  const qc = useQueryClient();
  const nav = useNavigate();
  async function logout() { await api.logout().catch(() => {}); qc.clear(); nav("/login"); }
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-20 items-center justify-between px-5 sm:px-8">
        <Wordmark className="h-[22px]" />
        <button type="button" onClick={logout} className="rounded-full px-3 py-1.5 text-[14px] text-ink/50 hover:text-ink">Log out</button>
      </header>
      <div className="mx-auto h-[3px] w-full max-w-[560px] overflow-hidden rounded-full bg-ink/[0.06] max-sm:mx-5 max-sm:w-auto">
        <div className="h-full rounded-full bg-iris transition-[width] duration-500 ease-[var(--ease-out)]" style={{ width: `${(step / total) * 100}%` }} />
      </div>
      <main className={cn("mx-auto w-full px-5 pb-24 pt-12", wide ? "max-w-[640px]" : "max-w-[560px]")}>
        <div className="flex items-start gap-3">
          {onBack && <IconButton label="Back" onClick={onBack} className="-ml-2 mt-0.5"><ChevronLeft /></IconButton>}
          <div className="min-w-0 flex-1">
            <h1 className="t-page">{title}</h1>
            <p className="mt-1 text-[14px] text-ink/50">{lead}</p>
          </div>
          <span className="mt-1.5 shrink-0 text-[13.5px] tabular-nums text-ink/40">{step} of {total}</span>
        </div>
        <div className="mt-10">{children}</div>
      </main>
      <BuildPill />
    </div>
  );
}
