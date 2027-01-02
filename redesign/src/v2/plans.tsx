// Plans, in one place: the cards (Settings, the upgrade window and the landing page all use them) and the window
// that opens when something needs a bigger plan. Cards are filled, not outlined: Grey/25, and Purple/50 for the plan
// you're on (or, where nobody's on one, the one most people pick). What's included sits on a white panel inside.
import { useState, type ReactNode } from "react";
import { TextMorph } from "torph/react";
import { PLANS, useBilling, useChangePlan, type Interval, type Plan } from "@/components/billing";
import type { PlanId } from "@/lib/api";
import { Btn, cn, Pill, Tabs } from "./ui";
import { card } from "./form";
import { CloseBtn, Modal } from "./modal";
import * as I from "./icons";

const RANK: Record<PlanId, number> = { free: 0, pro: 1, max: 2 };
const ICON: Record<PlanId, ReactNode> = { free: <I.SendIcon />, pro: <I.AutopilotActive />, max: <I.Sparkles /> };

export const IntervalTabs = ({ value, onChange }: { value: Interval; onChange: (v: Interval) => void }) =>
  <Tabs value={value} onChange={onChange} tabs={[{ value: "month", label: "Monthly" }, { value: "year", label: "Yearly, 2 months free" }]} />;

export function PlanCard({ plan: p, interval, on, tag, action }: { plan: Plan; interval: Interval; on: boolean; tag?: ReactNode; action: ReactNode }) {
  const monthly = interval === "year" ? Math.round(p.price.year / 12) : p.price.month;
  return (
    <article aria-label={p.name} className={cn(card(on), "flex flex-col gap-5 !p-2")}>
      <div className="flex flex-col gap-5 px-4 pt-4">
        <div className="flex h-6 items-center justify-between">
          <span className={cn("[&_svg]:size-6", on ? "text-purple-400" : "text-grey-400")}>{ICON[p.id]}</span>{tag}
        </div>
        <div className="flex flex-col gap-1">
          <h3 className="ts-md-bold text-grey-900">{p.name}</h3>
          <p className="ts-sm text-grey-500">{p.blurb}</p>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="font-[family-name:var(--font-title)] text-[32px] font-semibold leading-10 tracking-[-0.03em] tabular-nums text-grey-900"><TextMorph>{`$${monthly}`}</TextMorph></span>
          <span className="ts-sm text-grey-400">{!p.price.month ? "forever" : interval === "year" ? `a month, $${p.price.year} a year` : "a month"}</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-5 rounded-[16px] bg-white p-4">
        <ul className="flex flex-1 flex-col gap-2.5">
          {p.features.map((f) => <li key={f} className="ts-sm flex gap-2 text-grey-600"><span className={cn("mt-0.5 [&_svg]:size-4", on ? "text-purple-400" : "text-grey-400")}><I.CheckFill /></span>{f}</li>)}
        </ul>
        {action}
      </div>
    </article>
  );
}

/** The cards wired to the account: which one you're on, and switching. */
export function PlanPicker({ interval, from = "free", onDone }: { interval: Interval; /** Leave out smaller plans. */ from?: PlanId; onDone?: () => void }) {
  const b = useBilling();
  const change = useChangePlan();
  const plan = b.data?.plan ?? "free", mine = RANK[plan];
  const show = PLANS.filter((p) => RANK[p.id] >= RANK[from]);
  return (
    <div className={cn("grid gap-3", show.length === 3 ? "lg:grid-cols-3" : show.length === 2 && "sm:grid-cols-2")}>
      {show.map((p) => {
        const on = p.id === plan, sameBill = on && (p.id === "free" || b.data?.interval === interval);
        return (
          <PlanCard key={p.id} plan={p} interval={interval} on={on}
            tag={on ? <I.CheckCircleFill className="size-5" color="var(--color-purple-400)" /> : p.id === "pro" && plan === "free" ? <Pill tone="purple">Most picked</Pill> : undefined}
            action={sameBill ? <div className="ts-sm grid h-[38px] place-items-center rounded-[10px] bg-purple-50 text-purple-600">Your plan</div>
              : <Btn size="md" variant={RANK[p.id] > mine ? "dark" : "quiet"} className="w-full" disabled={change.isPending} onClick={() => change.mutate({ plan: p.id, interval }, { onSuccess: onDone })}>
                  {change.isPending && change.variables?.plan === p.id && <I.Loading className="animate-spin" />}
                  {on ? `Bill ${interval === "year" ? "yearly" : "monthly"}` : RANK[p.id] > mine ? `Upgrade to ${p.name}` : `Switch to ${p.name}`}
                </Btn>} />
        );
      })}
    </div>
  );
}

/** Opened by `useUpgrade()` from anywhere, with the reason. */
export function UpgradeModal({ open, need, why, onClose }: { open: boolean; need: PlanId; why: string; onClose: () => void }) {
  const [interval, setIv] = useState<Interval>("month");
  const from = need === "free" ? "pro" : need;
  const one = from === "max";
  return (
    <Modal open={open} onClose={onClose} label="Upgrade" className={one ? "max-w-[480px]!" : "max-w-[760px]!"}>
      <div className="flex min-h-0 flex-col gap-5 overflow-y-auto p-6 max-sm:p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1 pt-1">
            <h2 className="ts-lg text-grey-900">Upgrade{one ? " to Max" : ""}</h2>
            {why && <p className="ts-sm max-w-[520px] text-pretty text-grey-500">{why}</p>}
          </div>
          <CloseBtn onClose={onClose} />
        </div>
        <IntervalTabs value={interval} onChange={setIv} />
        <PlanPicker interval={interval} from={from} onDone={onClose} />
      </div>
    </Modal>
  );
}
