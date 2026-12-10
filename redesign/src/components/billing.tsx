import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check } from "@/ui/icons";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { api, type Billing, type PlanId } from "@/lib/api";
import { Button, cn, Pill, Segmented, Sheet } from "@/ui";

export type Interval = "month" | "year";
export interface Plan { id: PlanId; name: string; price: { month: number; year: number }; blurb: string; limit: number; features: string[] }

/** One list drives the pricing page, the upgrade sheet and Settings. Yearly is ten months' price. */
export const PLANS: Plan[] = [
  { id: "free", name: "Free", price: { month: 0, year: 0 }, limit: 10, blurb: "Try Iris on a few roles.",
    features: ["10 applications a month", "Apply by link and job search", "Application tracker with receipts", "Cover letters", "Answer bank", "Chrome extension"] },
  { id: "pro", name: "Pro", price: { month: 19, year: 190 }, limit: 300, blurb: "For an active search.",
    features: ["300 applications a month", "Autopilot: daily matches you approve", "Inbox sync for replies", "Interviews with prep sheets", "Everything in Free"] },
  { id: "max", name: "Max", price: { month: 49, year: 490 }, limit: 1000, blurb: "When you need volume, safely.",
    features: ["1,000 applications a month", "Auto-send strong matches", "A tailored resume for each role", "Priority in the apply queue", "Everything in Pro"] },
];
export const planName = (id: PlanId) => PLANS.find((p) => p.id === id)!.name;
const rank: Record<PlanId, number> = { free: 0, pro: 1, max: 2 };

export function useBilling() {
  return useQuery({ queryKey: ["billing"], queryFn: api.billing, staleTime: 60_000 });
}
/** True when the user's plan includes `need`. While loading, assume yes so nothing flashes locked. */
export function useHasPlan(need: PlanId) {
  const b = useBilling();
  return !b.data || rank[b.data.plan] >= rank[need];
}

// One upgrade sheet for the whole app, opened from anywhere with the reason it was opened.
const Ctx = createContext<(reason?: { need: PlanId; why: string }) => void>(() => {});
export const useUpgrade = () => useContext(Ctx);

export function UpgradeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ need: PlanId; why: string } | null>(null);
  return (
    <Ctx.Provider value={(r) => setState(r ?? { need: "pro", why: "" })}>
      {children}
      <UpgradeSheet open={!!state} need={state?.need ?? "pro"} why={state?.why ?? ""} onClose={() => setState(null)} />
    </Ctx.Provider>
  );
}

export function PlanCard({ plan, interval, current, cta, onPick, loading, highlight }:
  { plan: Plan; interval: Interval; current?: boolean; cta?: ReactNode; onPick?: () => void; loading?: boolean; highlight?: boolean }) {
  const monthly = interval === "year" ? Math.round(plan.price.year / 12) : plan.price.month;
  return (
    <div className={cn("flex flex-col rounded-2xl border bg-card p-5", highlight ? "border-ink shadow-[var(--shadow-card)]" : "border-line-2")}>
      <div className="flex items-center gap-2">
        <h3 className="text-[15px] font-semibold">{plan.name}</h3>
        {highlight && plan.id === "pro" && <Pill tone="blue">Most picked</Pill>}
        {current && <Pill tone="green">Current</Pill>}
      </div>
      <p className="mt-1 text-[13.5px] text-ink/50">{plan.blurb}</p>
      <div className="mt-4 flex items-baseline gap-1">
        <span className="text-[30px] font-semibold tracking-[-0.03em] tabular-nums">${monthly}</span>
        <span className="text-[13.5px] text-ink/45">{plan.price.month ? "/ month" : "forever"}</span>
      </div>
      <div className="h-5 text-[12.5px] text-ink/45">{interval === "year" && plan.price.year ? `$${plan.price.year} billed yearly` : ""}</div>
      <ul className="mt-4 grid flex-1 content-start gap-2">
        {plan.features.map((f) => <li key={f} className="flex items-start gap-2 text-[13.5px] text-ink/75"><Check className="mt-[3px] size-3.5 shrink-0 text-ok" />{f}</li>)}
      </ul>
      <div className="mt-5">
        {cta ?? (current ? <Button variant="outline" disabled className="w-full">Your plan</Button>
          : <Button variant={highlight ? "solid" : "outline"} className="w-full" onClick={onPick} loading={loading}>{plan.id === "free" ? "Switch to Free" : `Choose ${plan.name}`}</Button>)}
      </div>
    </div>
  );
}

export function useChangePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { plan: PlanId; interval: Interval }) => api.changePlan(p.plan, p.interval),
    onSuccess: (b: Billing) => { qc.setQueryData(["billing"], b); toast.success(b.plan === "free" ? "You're on Free from the end of this period" : `You're on ${planName(b.plan)}. Thanks for upgrading.`); },
  });
}

function UpgradeSheet({ open, need, why, onClose }: { open: boolean; need: PlanId; why: string; onClose: () => void }) {
  const billing = useBilling();
  const change = useChangePlan();
  const [interval, setIv] = useState<Interval>("month");
  const options = PLANS.filter((p) => rank[p.id] >= rank[need] && p.id !== "free");
  return (
    <Sheet open={open} onClose={onClose} title="Upgrade" width={560}>
      <div className="grid gap-5 p-5">
        {why && <p className="rounded-xl bg-iris-soft/60 px-4 py-3 text-[14px] text-iris-ink">{why}</p>}
        <Segmented value={interval} onChange={setIv} className="justify-self-start" options={[{ value: "month", label: "Monthly" }, { value: "year", label: "Yearly · 2 months free" }]} />
        <div className={cn("grid gap-3", options.length > 1 && "sm:grid-cols-2")}>
          {options.map((p) => (
            <PlanCard key={p.id} plan={p} interval={interval} current={billing.data?.plan === p.id} highlight={p.id === "pro" || options.length === 1}
              loading={change.isPending && change.variables?.plan === p.id}
              onPick={() => change.mutate({ plan: p.id, interval }, { onSuccess: onClose })} />
          ))}
        </div>
        <p className="text-[12.5px] text-ink/45">Lab build: choosing a plan switches it straight away; no card is charged. In production this opens checkout. <Link to="/settings/billing" onClick={onClose} className="underline">Compare every plan</Link></p>
      </div>
    </Sheet>
  );
}

/** Applications used this period. Shown in the sidebar and on Settings → Plan. */
export function UsageMeter({ compact }: { compact?: boolean }) {
  const b = useBilling();
  const upgrade = useUpgrade();
  if (!b.data) return null;
  const { used, limit } = b.data.usage;
  const pct = Math.min(100, (used / limit) * 100);
  const near = pct >= 80;
  return (
    <div className={cn(compact && "rounded-xl border border-line bg-card px-3 py-2.5")}>
      <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
        <span className="font-medium text-ink/80">{planName(b.data.plan)} plan</span>
        <span className="tabular-nums text-ink/45">{used} / {limit.toLocaleString()}</span>
      </div>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink/[0.07]"><div className={cn("h-full rounded-full", near ? "bg-warn" : "bg-iris")} style={{ width: `${pct}%` }} /></div>
      {compact && b.data.plan !== "max" && (
        <button type="button" onClick={() => upgrade({ need: b.data!.plan === "free" ? "pro" : "max", why: near ? "You're close to this month's limit. Upgrade to keep Iris applying." : "" })}
          className="mt-2 text-[12.5px] font-medium text-iris-ink hover:underline">{near ? "Running low · upgrade" : "Upgrade"}</button>
      )}
    </div>
  );
}
