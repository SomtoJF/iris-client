import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, ChevronDown, CircleAlert, CircleX, Clock, Inbox, MapPin, Rocket, Settings, ThumbsDown } from "@/ui/icons";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { api, type Match } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { Button, Card, Chip, cn, CompanyBadge, Empty, IconButton, Segmented, SkeletonRows } from "@/ui";
import { PageBody, PageHeader } from "./AppShell";

type View = "new" | "approved" | "skipped";

/** Fit as a number plus a short bar: green is strong, blue is worth a look, grey is a stretch. */
export function FitScore({ fit, className }: { fit: number; className?: string }) {
  const color = fit >= 85 ? "var(--color-ok)" : fit >= 75 ? "var(--color-iris)" : "rgba(29,29,31,0.3)";
  return (
    <div className={cn("flex w-[64px] flex-col items-end gap-1", className)} title={`${fit}% fit with your rules and resume`}>
      <span className="text-[13.5px] font-medium tabular-nums" style={{ color: fit >= 75 ? color : undefined }}>{fit}%</span>
      <span className="h-1 w-full overflow-hidden rounded-full bg-ink/[0.07]"><span className="block h-full rounded-full" style={{ width: `${fit}%`, background: color }} /></span>
    </div>
  );
}

const reasonIcon = { good: <Check className="text-ok" />, warn: <CircleAlert className="text-warn" />, bad: <CircleX className="text-bad" /> };
const ARR = { remote: "Remote", hybrid: "Hybrid", in_office: "In office" } as const;

export function useMatchDecision() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { id: string; action: "approve" | "skip" | "undo" }) => api.decideMatch(p.id, p.action),
    onMutate: async ({ id, action }) => {
      await qc.cancelQueries({ queryKey: ["matches"] });
      qc.setQueryData<Match[]>(["matches"], (old) => old?.map((m) => (m.id === id ? { ...m, status: action === "approve" ? "approved" : action === "skip" ? "skipped" : "new" } : m)));
    },
    onSettled: () => { qc.invalidateQueries({ queryKey: ["matches"] }); qc.invalidateQueries({ queryKey: ["jobs"] }); },
  });
}

function MatchRow({ m, onDecide }: { m: Match; onDecide: (action: "approve" | "skip" | "undo") => void }) {
  const [open, setOpen] = useState(false);
  const top = m.reasons.find((r) => r.kind !== "good") ?? m.reasons[0];
  return (
    <motion.li layout="position" exit={{ opacity: 0, height: 0, transition: { duration: 0.18 } }} className="overflow-hidden">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 md:grid-cols-[auto_minmax(0,1fr)_64px_auto]">
        <CompanyBadge name={m.companyName} url={m.url} size={32} />
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="min-w-0 text-left">
          <div className="flex items-center gap-1.5 text-[14px] text-ink">
            <span className="truncate">{m.title}</span>
            <ChevronDown className={cn("size-4 shrink-0 text-ink/30 transition-transform", open && "rotate-180")} />
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink/50">
            <span>{m.companyName}</span><span className="text-ink/20">·</span>
            <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{m.location}</span>
            {m.salary && <><span className="text-ink/20">·</span><span>{m.salary}</span></>}
          </div>
          {!open && top && (
            <div className="mt-1 flex items-center gap-1.5 truncate text-[12.5px] text-ink/55 [&_svg]:size-3.5 [&_svg]:shrink-0">{reasonIcon[top.kind]}<span className="truncate">{top.text}</span></div>
          )}
        </button>
        <FitScore fit={m.fit} className="hidden md:flex" />
        <div className="flex items-center gap-1.5">
          {m.status === "new" ? (
            <>
              <IconButton label={`Skip ${m.title} at ${m.companyName}`} outline onClick={() => onDecide("skip")}><ThumbsDown /></IconButton>
              <Button size="sm" onClick={() => onDecide("approve")}>Apply</Button>
            </>
          ) : (
            <Button size="sm" variant="quiet" onClick={() => onDecide("undo")}>Undo</Button>
          )}
        </div>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}>
            <div className="grid gap-4 px-4 pb-4 pl-[60px] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div>
                <div className="t-label">The role</div>
                <p className="mt-1.5 text-[13.5px] leading-[1.55] text-ink/70">{m.summary}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Chip>{ARR[m.arrangement]}</Chip>
                  <Chip icon={<Clock />}>Posted {timeAgo(m.postedAt)}</Chip>
                </div>
                <a href={m.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-[13.5px] text-iris-ink hover:underline">Open the posting<ArrowUpRight className="size-3.5" /></a>
              </div>
              <div>
                <div className="t-label">Why Iris picked it</div>
                <ul className="mt-1.5 grid gap-1.5">
                  {m.reasons.map((r) => (
                    <li key={r.text} className="flex items-start gap-2 text-[13.5px] text-ink/75 [&_svg]:mt-[2px] [&_svg]:size-4 [&_svg]:shrink-0">{reasonIcon[r.kind]}{r.text}</li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export default function Matches() {
  const [view, setView] = useState<View>("new");
  const matches = useQuery({ queryKey: ["matches"], queryFn: api.matches });
  const pilot = useQuery({ queryKey: ["autopilot"], queryFn: api.autopilot });
  const decide = useMatchDecision();
  const all = matches.data ?? [];
  const rows = useMemo(() => all.filter((m) => m.status === view).sort((a, b) => b.fit - a.fit), [all, view]);
  const strong = all.filter((m) => m.status === "new" && m.fit >= 85);
  const count = (v: View) => all.filter((m) => m.status === v).length;

  function act(m: Match, action: "approve" | "skip" | "undo") {
    decide.mutate({ id: m.id, action });
    if (action === "approve") toast.success(`Queued: ${m.title} at ${m.companyName}`, { action: { label: "Undo", onClick: () => decide.mutate({ id: m.id, action: "undo" }) } });
    if (action === "skip") toast(`Skipped ${m.companyName}. Iris will show fewer like it.`, { action: { label: "Undo", onClick: () => decide.mutate({ id: m.id, action: "undo" }) } });
  }
  function approveStrong() {
    strong.forEach((m) => decide.mutate({ id: m.id, action: "approve" }));
    toast.success(`Queued ${strong.length} strong ${strong.length === 1 ? "match" : "matches"}`);
  }

  const p = pilot.data;
  const noRules = p && p.targets.titles.length === 0;

  return (
    <>
      <PageHeader title="Matches" lead="Roles Iris found against your rules. Nothing is sent until you say so."
        actions={strong.length > 0 && view === "new" ? <Button variant="outline" onClick={approveStrong}><Check />Apply to {strong.length} strong {strong.length === 1 ? "match" : "matches"}</Button> : undefined} />
      <PageBody className="grid gap-5">
        {p && !noRules && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-sunk/70 px-4 py-2.5 text-[13px] text-ink/60">
            <Rocket className="size-4 text-ink/45" />
            <span>{p.enabled ? `Autopilot checked ${p.lastRunAt ? timeAgo(p.lastRunAt) : "recently"}` : "Autopilot is paused"} for <span className="text-ink">{p.targets.titles.slice(0, 2).join(", ")}{p.targets.titles.length > 2 ? ` +${p.targets.titles.length - 2}` : ""}</span> in <span className="text-ink">{p.targets.locations.slice(0, 2).join(", ") || "anywhere"}{p.targets.locations.length > 2 ? ` +${p.targets.locations.length - 2}` : ""}</span></span>
            <Link to="/autopilot" className="ml-auto inline-flex items-center gap-1 text-ink/60 hover:text-ink"><Settings className="size-3.5" />Edit rules</Link>
          </div>
        )}

        {!noRules && <Segmented value={view} onChange={setView} className="justify-self-start" options={[
          { value: "new", label: <>To review <span className="tabular-nums text-ink/40">{count("new")}</span></> },
          { value: "approved", label: <>Applied <span className="tabular-nums text-ink/40">{count("approved")}</span></> },
          { value: "skipped", label: <>Skipped <span className="tabular-nums text-ink/40">{count("skipped")}</span></> },
        ]} />}

        <Card className="overflow-hidden">
          {matches.isPending ? <SkeletonRows rows={5} /> : noRules ? (
            <Empty icon={<Rocket />} title="Tell Iris what you're looking for" body="Add a job title and a location in Autopilot. Iris searches every day and lists what fits here for you to approve."
              action={<Link to="/autopilot" className="inline-flex h-8 items-center rounded-[10px] bg-ink px-3 text-[13.5px] font-medium text-white">Set up Autopilot</Link>} />
          ) : rows.length === 0 ? (
            <Empty icon={<Inbox />} title={view === "new" ? "You're all caught up" : view === "approved" ? "Nothing approved yet" : "Nothing skipped"}
              body={view === "new" ? "Iris checks again on its next run. New matches land here." : undefined} />
          ) : (
            <ul className="divide-y divide-line">
              <AnimatePresence initial={false}>
                {rows.map((m) => <MatchRow key={m.id} m={m} onDecide={(a) => act(m, a)} />)}
              </AnimatePresence>
            </ul>
          )}
        </Card>
      </PageBody>
    </>
  );
}
