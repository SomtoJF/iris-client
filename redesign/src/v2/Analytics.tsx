// Analytics in the Section 2 language: the Overview 4-up stat card, one bar chart that uses the reply squares
// and status colours from the tables, and a by-role table. Counts come from the applications you already have.
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import type { AppStatus, JobApplication, ResponseStatus } from "@/lib/api";
import { useAllJobs, Stat } from "./Overview";
import { APP_STATUS, EmptyState, Page, REPLY, Shimmer, Square, Tabs, TableHead, type Tone } from "./ui";

const TONE_FILL: Record<Tone, string> = {
  grey: "var(--color-grey-300)", blue: "var(--color-blue-500)", sky: "var(--color-sky-400)", green: "var(--color-green-600)",
  orange: "var(--color-orange-500)", red: "var(--color-red-500)", purple: "var(--color-purple-400)", pink: "var(--color-pink-600)",
};
const replied = (a: JobApplication) => !["none", "ghosted"].includes(a.responseStatus);
const good = (a: JobApplication) => ["interviewing", "offer", "offer_accepted"].includes(a.responseStatus);
const baseRole = (t: string) => t.replace(/^(senior|lead|staff|principal|junior)\s+/i, "").replace(/,.*$/, "").trim();
const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "–");

type Bar = { key: string; label: string; color: string; n: number };
/** Horizontal bars, 12px tall, r4, on a Grey/50 track; the count sits at the end of each bar. */
function Bars({ bars }: { bars: Bar[] }) {
  const max = Math.max(1, ...bars.map((b) => b.n));
  return (
    <div className="grid gap-3">
      {bars.map((b, i) => (
        <div key={b.key} className="grid grid-cols-[150px_minmax(0,1fr)_40px] items-center gap-4">
          <span className="ts-sm flex items-center gap-2 truncate text-grey-800"><Square color={b.color} />{b.label}</span>
          <div className="h-3 overflow-hidden rounded-[4px] bg-grey-25">
            <motion.div className="h-full rounded-[4px]" style={{ background: b.color }}
              initial={{ width: 0 }} animate={{ width: `${(b.n / max) * 100}%` }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: i * 0.03 }} />
          </div>
          <span className="ts-sm text-right tabular-nums text-grey-900">{b.n}</span>
        </div>
      ))}
    </div>
  );
}

export default function Analytics() {
  const jobs = useAllJobs();
  const [by, setBy] = useState<"reply" | "status">("reply");
  const apps = jobs.data?.data ?? [];
  const s = useMemo(() => {
    const sent = apps.filter((a) => a.status === "applied");
    const roles = new Map<string, JobApplication[]>();
    sent.forEach((a) => { const r = baseRole(a.jobTitle); roles.set(r, [...(roles.get(r) ?? []), a]); });
    return {
      sent, replies: sent.filter(replied), good: sent.filter(good),
      roles: [...roles].map(([role, list]) => ({ role, sent: list.length, replies: list.filter(replied).length, good: list.filter(good).length })).sort((a, b) => b.sent - a.sent),
    };
  }, [apps]);

  const bars: Bar[] = by === "reply"
    ? (Object.keys(REPLY) as ResponseStatus[]).map((r) => ({ key: r, label: REPLY[r].label, color: REPLY[r].color, n: s.sent.filter((a) => a.responseStatus === r).length }))
    : (Object.keys(APP_STATUS) as AppStatus[]).map((k) => ({ key: k, label: APP_STATUS[k].label, color: TONE_FILL[APP_STATUS[k].tone], n: apps.filter((a) => a.status === k).length }));

  return (
    <Page title="Analytics" className="mx-auto w-full max-w-[1340px]">
      {jobs.isPending ? <div className="grid gap-4"><Shimmer className="h-[110px]" /><Shimmer className="h-[260px]" /></div>
        : !apps.length ? <EmptyState art="send" title="Nothing to measure yet" body="Once Iris has sent a few applications, you'll see how many got replies here." />
        : <>
          <div className="grid overflow-hidden rounded-[16px] border border-grey-100 sm:grid-cols-2 lg:grid-cols-4 [&>*+*]:border-grey-100 max-lg:[&>*:nth-child(n+3)]:border-t sm:[&>*:nth-child(even)]:border-l lg:[&>*+*]:border-l">
            <Stat to="/applications?status=applied" color="var(--color-green-600)" label="Applications sent" value={s.sent.length} sub="All time" />
            <Stat to="/applications" color="var(--color-sky-400)" label="Got a reply" value={s.replies.length} sub="Any answer, good or bad" />
            <Stat to="/applications" color="var(--color-purple-400)" label="Reply rate" value={pct(s.replies.length, s.sent.length)} sub="Replies ÷ sent" />
            <Stat to="/applications?reply=interviewing" color="var(--color-blue-500)" label="Interviews and offers" value={s.good.length} sub={`${pct(s.good.length, s.sent.length)} of sent`} />
          </div>

          <section className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="ts-md-bold text-grey-900">{by === "reply" ? "Replies to sent applications" : "Every application by status"}</h2>
              <Tabs value={by} onChange={setBy} tabs={[{ value: "reply", label: "Replies" }, { value: "status", label: "Status" }]} />
            </div>
            <Bars bars={bars} />
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="ts-md-bold text-grey-900">By role</h2>
            <div className="overflow-x-auto"><div className="min-w-[560px]">
              <TableHead className="grid grid-cols-[minmax(0,1fr)_100px_100px_120px_110px]">
                <span className="px-3">Role</span><span className="px-3 text-right">Sent</span><span className="px-3 text-right">Replies</span><span className="px-3 text-right">Interviews</span><span className="px-3 text-right">Reply rate</span>
              </TableHead>
              {s.roles.map((r) => (
                <div key={r.role} className="ts-sm grid h-12 grid-cols-[minmax(0,1fr)_100px_100px_120px_110px] items-center border-b border-grey-50 px-2 tabular-nums">
                  <span className="truncate px-3 text-grey-900">{r.role}</span>
                  <span className="px-3 text-right text-grey-600">{r.sent}</span>
                  <span className="px-3 text-right text-grey-600">{r.replies}</span>
                  <span className="px-3 text-right text-grey-600">{r.good}</span>
                  <span className="px-3 text-right text-grey-900">{pct(r.replies, r.sent)}</span>
                </div>
              ))}
            </div></div>
          </section>
          <p className="ts-sm text-grey-400">Mark replies on each application so these stay accurate.</p>
        </>}
    </Page>
  );
}
