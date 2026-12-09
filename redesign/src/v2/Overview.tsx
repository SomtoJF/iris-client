// Figma: Frame 2147226742 (Overview). Content is 1260 max, centred, 32/40 padding, 32 between blocks.
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { api, type Interview, type JobApplication } from "@/lib/api";
import { useBilling } from "@/components/billing";
import { inFlight, needsYou } from "@/lib/status";
import { ApplyButton } from "./Shell";
import { ago, AutopilotStrip, Btn, Chip, cn, IrisMark, JobTitle, Logo, Page, Shimmer, Square, StatusPill } from "./ui";
import * as I from "./icons";

const DAY = 864e5;
const sentAt = (a: JobApplication) => +new Date(a.appliedAt ?? a.createdAt);
const baseRole = (t: string) => t.replace(/^(senior|lead|staff|principal|junior)\s+/i, "").replace(/,.*$/, "").trim();
const short = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((+t - +y) / DAY + 1) / 7);
}
function weekStart(offset: number) {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - offset * 7);
  return d;
}

export function useAllJobs() {
  return useQuery({ queryKey: ["jobs", "all"], queryFn: () => api.jobs({ page: 1, limit: 500 }), staleTime: 30_000 });
}

/** A dotted-underline fact in the recap. Each one opens the list it counts. */
const Fact = ({ to, children }: { to: string; children: ReactNode }) =>
  <Link to={to} className="text-grey-900 underline decoration-grey-300 decoration-dotted decoration-[1.5px] underline-offset-[5px] hover:decoration-grey-900">{children}</Link>;

/** "Rectangle 5274", 15 weeks. Inactive Grey/50, this week Purple/400, r4. */
function Weeks({ apps }: { apps: JobApplication[] }) {
  const weeks = Array.from({ length: 15 }, (_, i) => {
    const from = weekStart(14 - i), to = +from + 7 * DAY;
    return { from, n: apps.filter((a) => { const t = sentAt(a); return t >= +from && t < to; }).length };
  });
  const max = Math.max(1, ...weeks.map((w) => w.n));
  return (
    <div className="flex flex-col gap-3 pt-3" role="img" aria-label="Applications per week, last 15 weeks">
      <div className="flex h-[89px] items-end gap-1">
        {weeks.map((w, i) => (
          <div key={i} title={`Week of ${short(w.from)}: ${w.n} application${w.n === 1 ? "" : "s"}`}
            className={cn("flex-1 rounded-[4px] transition-[height] duration-500 ease-[var(--ease-out)]", i === 14 ? "bg-purple-400" : "bg-grey-50")}
            style={{ height: 15 + (w.n / max) * 74 }} />
        ))}
      </div>
      <div className="flex gap-1">
        {weeks.map((w, i) => <span key={i} className={cn("ts-xs flex-1 text-center tabular-nums", i === 14 ? "text-grey-900" : "text-grey-300")}>W{isoWeek(w.from)}</span>)}
      </div>
    </div>
  );
}

/** Figma "Frame 2147226745": three 24px r8 logos fanned like cards, -16 overlap, 2px white ring, tilted 7° / 0° / -8°. */
const TILT = [7, 0, -8];
function Fan({ companies }: { companies: JobApplication[] }) {
  return (
    <span className="mx-1.5 inline-flex items-center pr-1">
      {companies.map((c, i) => (
        <span key={c.id} className={cn("inline-flex rounded-[8px] ring-2 ring-white", i && "-ml-4")} style={{ transform: `rotate(${TILT[i] ?? 0}deg)`, zIndex: i }}>
          <Logo name={c.companyName} url={c.url} size={24} />
        </span>
      ))}
    </span>
  );
}

/** One cell of the 4-up stat card ("Container", r16, Neutral/100 hairline). */
export function Stat({ to, color, label, value, sub }: { to: string; color: string; label: string; value: ReactNode; sub: ReactNode }) {
  return (
    <Link to={to} className="group flex min-w-0 flex-col gap-3 p-4 transition-colors hover:bg-grey-25">
      <div className="ts-xs flex items-center gap-2 text-grey-600"><Square color={color} />{label}
        <I.ArrowRight className="ml-auto size-3.5 text-grey-300 opacity-0 transition-opacity group-hover:opacity-100" /></div>
      <div className="ts-h5 tabular-nums text-grey-900">{value}</div>
      <div className="ts-xs truncate text-grey-400">{sub}</div>
    </Link>
  );
}

/** A titled block below the stats: "Needs you" and "Coming up". Rows use the table row language (72px, Grey/50 rule). */
function Block({ title, to, link, children }: { title: string; to: string; link: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="ts-sm-bold text-grey-900">{title}</h2>
        <Link to={to} className="ts-sm inline-flex items-center gap-1 text-grey-500 hover:text-grey-900 [&_svg]:size-4">{link}<I.ArrowRight /></Link>
      </div>
      <div className="flex flex-col">{children}</div>
    </section>
  );
}
const Row = ({ to, children }: { to: string; children: ReactNode }) =>
  <Link to={to} className="flex h-[64px] items-center gap-3 border-b border-grey-50 px-2 transition-colors last:border-b-0 hover:bg-grey-25">{children}</Link>;
const Quiet = ({ children }: { children: ReactNode }) => <p className="ts-sm rounded-[10px] bg-grey-25 px-3 py-4 text-grey-500">{children}</p>;
const FORMAT = { video: { label: "Video", icon: <I.Video /> }, phone: { label: "Phone", icon: <I.Phone /> }, onsite: { label: "In person", icon: <I.Building /> } } as const;
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

const RANGES = [{ days: 7, label: "Last 7 days" }, { days: 30, label: "Last 30 days" }, { days: 90, label: "Last 90 days" }];

export default function Overview() {
  const jobs = useAllJobs();
  const billing = useBilling();
  const auto = useQuery({ queryKey: ["autopilot"], queryFn: api.autopilot });
  const matches = useQuery({ queryKey: ["matches"], queryFn: api.matches });
  const interviews = useQuery({ queryKey: ["interviews"], queryFn: api.interviews });
  const next: Interview[] = (interviews.data ?? []).filter((iv) => iv.status === "scheduled" && +new Date(iv.startsAt) > Date.now())
    .sort((x, y) => +new Date(x.startsAt) - +new Date(y.startsAt)).slice(0, 3);
  const [range, setRange] = useState(0);
  const days = RANGES[range].days;

  const s = useMemo(() => {
    const apps = jobs.data?.data ?? [];
    const now = Date.now(), from = now - days * DAY, prevFrom = from - days * DAY;
    const inRange = apps.filter((a) => sentAt(a) >= from);
    const prev = apps.filter((a) => sentAt(a) >= prevFrom && sentAt(a) < from).length;
    const companies = [...new Map(inRange.map((a) => [a.companyName, a])).values()];
    const roles = new Map<string, number>();
    inRange.forEach((a) => { const r = baseRole(a.jobTitle); roles.set(r, (roles.get(r) ?? 0) + 1); });
    const role = [...roles].sort((a, b) => b[1] - a[1])[0]?.[0];
    return {
      apps, inRange, companies, role,
      change: prev ? Math.round(((inRange.length - prev) / prev) * 100) : null,
      waiting: apps.filter((a) => needsYou(a.status)),
      applying: apps.filter((a) => inFlight(a.status)).length,
      replies: apps.filter((a) => ["interviewing", "offer", "offer_accepted"].includes(a.responseStatus)).length,
      oldestWaiting: apps.filter((a) => needsYou(a.status)).sort((a, b) => +new Date(a.updatedAt) - +new Date(b.updatedAt))[0],
      period: `${short(new Date(from))} – ${short(new Date(now))}`,
    };
  }, [jobs.data, days]);

  const a = auto.data;
  const toReview = matches.data?.filter((m) => m.status === "new").length ?? 0;
  const usage = billing.data?.usage;
  const credits = usage ? Math.max(0, usage.limit - usage.used) : null;

  return (
    <Page title="Overview" action={<ApplyButton />} className="mx-auto w-full max-w-[1340px]">
      <section className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-6">
          <h2 className="ts-sm text-grey-500">This {days === 7 ? "week" : "period"} in applications</h2>
          <label className="ts-sm relative inline-flex h-8 items-center rounded-[10px] border border-grey-100 bg-white text-grey-900 transition-colors hover:bg-grey-25">
            <select value={range} onChange={(e) => setRange(+e.target.value)} aria-label="Range"
              className="h-full cursor-pointer appearance-none rounded-[10px] bg-transparent pl-2.5 pr-8 outline-none">
              {RANGES.map((r, i) => <option key={r.days} value={i}>{r.label}</option>)}
            </select>
            <I.Down className="pointer-events-none absolute right-2.5 size-4 text-grey-500" />
          </label>
        </div>

        {jobs.isPending ? <div className="grid gap-2"><Shimmer className="h-7 w-3/4" /><Shimmer className="h-7 w-2/3" /></div> : (
          <p className="ts-lg text-grey-500 [&>*]:align-middle">
            {s.inRange.length ? <>
              <span className="mr-2 inline-flex items-center gap-1 text-grey-900"><IrisMark className="size-6" /><span className="font-semibold">iris</span></span>
              applied to {s.inRange.length} role{s.inRange.length === 1 ? "" : "s"} at{" "}
              <Fan companies={s.companies.slice(0, 3)} />
              <Fact to="/applications">{s.companies.length} compan{s.companies.length === 1 ? "y" : "ies"}</Fact>
              {s.change !== null && s.change !== 0 && <>, <span className={s.change > 0 ? "text-green-600" : "text-grey-900"}>{s.change > 0 ? "up" : "down"} {Math.abs(s.change)}%</span> on the {days === 7 ? "week" : "period"} before</>}
              {s.role && <>. Mostly{" "}
                <span className="inline-flex items-center gap-1"><I.Palette3 className="size-6 text-grey-400" /><Fact to={`/applications?search=${encodeURIComponent(s.role)}`}>{s.role}</Fact></span> roles</>}.{" "}
              {s.waiting.length ? <><Fact to="/applications?status=blocked">{s.waiting.length} application{s.waiting.length === 1 ? " is" : "s are"}</Fact> waiting on you</> : "Nothing is waiting on you"}
              {s.replies ? <>, and <Fact to="/applications?reply=interviewing">{s.replies} repl{s.replies === 1 ? "y" : "ies"}</Fact> turned into interviews or offers.</> : "."}
            </> : <>
              <span className="mr-2 inline-flex items-center gap-1 text-grey-900"><IrisMark className="size-6" /><span className="font-semibold">iris</span></span>
              hasn't sent anything in the {RANGES[range].label.toLowerCase()}. <Fact to="/autopilot">Turn on Autopilot</Fact> or paste a job link to start.
            </>}
          </p>
        )}

        <Weeks apps={s.apps} />
      </section>

      <div className="grid overflow-hidden rounded-[16px] border border-grey-100 sm:grid-cols-2 lg:grid-cols-4 [&>*+*]:border-grey-100 max-lg:[&>*:nth-child(n+3)]:border-t sm:[&>*:nth-child(even)]:border-l lg:[&>*+*]:border-l">
        <Stat to="/applications?status=blocked" color="var(--color-orange-500)" label="Needs you" value={s.waiting.length}
          sub={s.oldestWaiting ? `Oldest since ${short(new Date(s.oldestWaiting.updatedAt))}` : `Nothing in the ${RANGES[range].label.toLowerCase()}`} />
        <Stat to="/applications?status=processing" color="var(--color-yellow-500)" label="Applying now" value={s.applying} sub="Queued and in progress" />
        <Stat to="/applications?reply=interviewing" color="var(--color-blue-500)" label="Interviews and offers" value={s.replies} sub={s.period} />
        <Stat to="/settings/billing" color="var(--color-green-600)" label="Remaining credits" value={credits ?? "–"}
          sub={usage ? `${short(new Date(usage.periodStart))} – ${short(new Date(usage.periodEnd))}` : " "} />
      </div>

      {a && (
        <AutopilotStrip icon={<I.Autopilot />}
          action={toReview > 0
            ? <Link to="/matches"><Btn variant="raised" size="sm">Review {toReview} match{toReview === 1 ? "" : "es"}<I.ArrowRight /></Btn></Link>
            : <Link to="/autopilot"><Btn variant="raised" size="sm">{a.enabled ? "Edit rules" : "Turn on"}<I.ArrowRight /></Btn></Link>}>
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="text-purple-800">Autopilot is {a.enabled ? "on" : "paused"}</span>
            {a.enabled ? <span>{a.todayCount} of {a.dailyLimit} applications today</span> : <span>Matches wait for you until you turn it back on</span>}
          </span>
        </AutopilotStrip>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        <Block title="Needs you" to="/applications?status=blocked" link="All applications">
          {jobs.isPending ? <Shimmer className="h-[128px]" />
            : s.waiting.length ? s.waiting.slice(0, 3).map((j) => (
              <Row key={j.id} to={`/applications?id=${j.id}`}>
                <Logo name={j.companyName} url={j.url} />
                <div className="min-w-0 flex-1"><JobTitle title={j.jobTitle} company={j.companyName} /></div>
                <StatusPill status={j.status} />
                <span className="ts-sm hidden w-16 shrink-0 text-right text-grey-400 sm:block">{ago(j.updatedAt)}</span>
              </Row>
            ))
            : <Quiet>Nothing needs you. Iris will flag any application that gets stuck on a question.</Quiet>}
        </Block>
        <Block title="Coming up" to="/schedule" link="Schedule">
          {interviews.isPending ? <Shimmer className="h-[128px]" />
            : next.length ? next.map((iv) => (
              <Row key={iv.id} to={`/schedule?id=${iv.id}`}>
                <Logo name={iv.companyName} url={iv.url} />
                <div className="min-w-0 flex-1"><JobTitle title={iv.stage} company={iv.companyName} /></div>
                <Chip icon={FORMAT[iv.format].icon}>{FORMAT[iv.format].label}</Chip>
                <span className="ts-sm hidden w-[150px] shrink-0 text-right text-grey-500 sm:block">{when(iv.startsAt)}</span>
              </Row>
            ))
            : <Quiet>No interviews booked. When an invite lands in your inbox, it shows up here.</Quiet>}
        </Block>
      </div>
    </Page>
  );
}
