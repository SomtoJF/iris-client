// Analytics in the Section 2 language. A range switch drives everything: the 4-up stat card (numbers morph
// when the range changes), sent vs replies over time, sent vs replies by role as paired bars, and where
// replies stand. Every chart answers hover with the same dark tooltip. Counts come from your applications.
import { useMemo, useState, type ReactNode } from "react";
import { TextMorph } from "torph/react";
import type { AppStatus, JobApplication, ResponseStatus } from "@/lib/api";
import { useAllJobs, Stat } from "./Overview";
import { APP_STATUS, EmptyState, Page, REPLY, Shimmer, Tabs, TableHead, type Tone } from "./ui";
import { Legend, PairBars, WeekLine, type PairRow } from "./charts";
import * as I from "./icons";

const TONE_FILL: Record<Tone, string> = {
  grey: "var(--color-grey-300)", blue: "var(--color-blue-500)", sky: "var(--color-sky-400)", green: "var(--color-green-600)",
  orange: "var(--color-orange-500)", red: "var(--color-red-500)", purple: "var(--color-purple-400)", pink: "var(--color-pink-600)",
};
const tint = (c: string) => `color-mix(in srgb, ${c} 26%, white)`;
const ROLE_COLORS = ["var(--color-purple-400)", "var(--color-sky-400)", "var(--color-blue-500)", "var(--color-green-600)", "var(--color-orange-500)", "var(--color-pink-600)"];
const DAY = 864e5;
const sentAt = (a: JobApplication) => +new Date(a.appliedAt ?? a.createdAt);
const replied = (a: JobApplication) => !["none", "ghosted"].includes(a.responseStatus);
const good = (a: JobApplication) => ["interviewing", "offer", "offer_accepted"].includes(a.responseStatus);
const baseRole = (t: string) => t.replace(/^(senior|lead|staff|principal|junior)\s+/i, "").replace(/,.*$/, "").trim();
const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "–");

type Range = "4" | "12" | "26";
const RANGES: { value: Range; label: string }[] = [{ value: "4", label: "4 weeks" }, { value: "12", label: "12 weeks" }, { value: "26", label: "6 months" }];

function weekStart(offset: number) {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - offset * 7);
  return d;
}

/** A bordered r16 card: icon and title on the left, a control on the right, then the chart. */
function Card({ icon, title, right, children }: { icon: ReactNode; title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col rounded-[16px] border border-grey-100">
      <header className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 border-b border-grey-50 px-5 py-3">
        <h2 className="ts-md-bold flex items-center gap-2 text-grey-900 [&>svg]:size-5 [&>svg]:text-grey-500">{icon}<TextMorph>{title}</TextMorph></h2>
        {right}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

export default function Analytics() {
  const jobs = useAllJobs();
  const [range, setRange] = useState<Range>("12");
  const [by, setBy] = useState<"reply" | "status">("reply");
  const apps = jobs.data?.data ?? [];
  const weeks = +range;

  const s = useMemo(() => {
    const from = +weekStart(weeks - 1);
    const all = apps.filter((a) => sentAt(a) >= from);
    const sent = all.filter((a) => a.status === "applied");
    // The line always gets 6 months; the range only changes how much of it is in view, so switching zooms.
    const sentAll = apps.filter((a) => a.status === "applied");
    const buckets = Array.from({ length: 26 }, (_, i) => {
      const start = weekStart(25 - i), end = +start + 7 * DAY;
      const list = sentAll.filter((a) => { const t = sentAt(a); return t >= +start && t < end; });
      return { start, sent: list.length, replies: list.filter(replied).length };
    });
    const roles = new Map<string, JobApplication[]>();
    sent.forEach((a) => { const r = baseRole(a.jobTitle); roles.set(r, [...(roles.get(r) ?? []), a]); });
    return {
      all, sent, replies: sent.filter(replied), good: sent.filter(good), buckets,
      roles: [...roles].map(([role, list]) => ({ role, sent: list.length, replies: list.filter(replied).length, good: list.filter(good).length })).sort((a, b) => b.sent - a.sent),
    };
  }, [apps, weeks]);

  const roleRows: PairRow[] = s.roles.slice(0, 6).map((r, i) => { const c = ROLE_COLORS[i % ROLE_COLORS.length]; return { key: r.role, label: r.role, color: c, tint: tint(c), a: r.sent, b: r.replies }; });
  const standRows: PairRow[] = by === "reply"
    ? (Object.keys(REPLY) as ResponseStatus[]).map((r) => ({ key: r, label: REPLY[r].label, color: REPLY[r].color, tint: tint(REPLY[r].color), a: s.sent.filter((a) => a.responseStatus === r).length }))
    : (Object.keys(APP_STATUS) as AppStatus[]).map((k) => ({ key: k, label: APP_STATUS[k].label, color: TONE_FILL[APP_STATUS[k].tone], tint: tint(TONE_FILL[APP_STATUS[k].tone]), a: s.all.filter((a) => a.status === k).length }));
  const span = RANGES.find((r) => r.value === range)!.label;

  return (
    <Page title="Analytics" className="mx-auto w-full max-w-[1340px]" action={apps.length ? <Tabs value={range} onChange={setRange} tabs={RANGES} /> : undefined}>
      {jobs.isPending ? <div className="grid gap-4"><Shimmer className="h-[110px]" /><Shimmer className="h-[320px]" /></div>
        : !apps.length ? <EmptyState art="send" title="Nothing to measure yet" body="Once Iris has sent a few applications, you'll see how many got replies here." />
        : <>
          <div className="grid overflow-hidden rounded-[16px] border border-grey-100 sm:grid-cols-2 lg:grid-cols-4 [&>*+*]:border-grey-100 max-lg:[&>*:nth-child(n+3)]:border-t sm:[&>*:nth-child(even)]:border-l lg:[&>*+*]:border-l">
            <Stat to="/applications?status=applied" color="var(--color-purple-400)" label="Applications sent" value={<TextMorph>{String(s.sent.length)}</TextMorph>} sub={`Last ${span}`} />
            <Stat to="/applications" color="var(--color-sky-400)" label="Got a reply" value={<TextMorph>{String(s.replies.length)}</TextMorph>} sub="Any answer, good or bad" />
            <Stat to="/applications" color="var(--color-green-600)" label="Reply rate" value={<TextMorph>{pct(s.replies.length, s.sent.length)}</TextMorph>} sub="Replies ÷ sent" />
            <Stat to="/applications?reply=interviewing" color="var(--color-blue-500)" label="Interviews and offers" value={<TextMorph>{String(s.good.length)}</TextMorph>} sub={`${pct(s.good.length, s.sent.length)} of sent`} />
          </div>

          <Card icon={<I.ChartLine />} title="Sent and replies per week"
            right={<Legend items={[{ color: "var(--color-purple-400)", label: "Sent" }, { color: "var(--color-sky-400)", label: "Replies" }]} />}>
            <WeekLine weeks={weeks} starts={s.buckets.map((b) => b.start)}
              series={[
                { key: "sent", label: "sent", color: "#865cff", values: s.buckets.map((b) => b.sent) },
                { key: "replies", label: "replies", color: "#54bdfb", values: s.buckets.map((b) => b.replies) },
              ]} />
          </Card>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[repeat(2,minmax(0,1fr))]">
            <Card icon={<I.ChartBar />} title="Sent and replies by role" right={<Legend items={[{ color: "var(--color-grey-500)", label: "Sent" }, { color: "var(--color-grey-200)", label: "Replies" }]} />}>
              {roleRows.length ? <PairBars key={range} rows={roleRows} aLabel="sent" bLabel="replies" labelWidth={150} /> : <p className="ts-sm text-grey-400">Nothing sent in the last {span}.</p>}
            </Card>
            <Card icon={<I.ChartBar />} title={by === "reply" ? "Where replies stand" : "Every application by status"}
              right={<Tabs value={by} onChange={setBy} tabs={[{ value: "reply", label: "Replies" }, { value: "status", label: "Status" }]} />}>
              <PairBars key={by + range} rows={standRows} aLabel="applications" labelWidth={150} />
            </Card>
          </div>

          <section className="flex flex-col gap-3">
            <h2 className="ts-md-bold text-grey-900">By role, in numbers</h2>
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
