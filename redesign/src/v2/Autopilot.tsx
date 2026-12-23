// Autopilot, as drawn in Figma (Section 2, node 1376:17133): the avatar and a status sentence with Pause, then
// three tabs. Decision & Limits is the designed tab (approval cards and a stepped daily limit). Preferences and
// Exceptions hold the rest of today's rules in the shared settings rows. One save bar covers all three.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { TextMorph } from "torph/react";
import { toast } from "sonner";
import { api, type Arrangement, type Autopilot as Pilot, type Seniority } from "@/lib/api";
import { useResumes } from "@/components/resumes";
import { useHasPlan, useUpgrade } from "@/components/billing";
import { Btn, category, cn, IrisMark, Page, Shimmer, Tabs } from "./ui";
import { Range, Row, SaveBar, Section, Segment, Switch, TagInput, Toggles } from "./form";
import { MoneyInput, ResumeSelect, SuggestTags } from "./pickers";
import { describePlace, JOB_TITLES, PLACES, PlaceIcon, POPULAR_PLACES } from "./places";
import { ApplyButton } from "./Shell";
import { IrisAvatar } from "./avatar";
import * as I from "./icons";

/** "1 minute", "6 hours", "2 days": a span with no "ago" or "in". */
const span = (ms: number) => {
  const m = Math.max(1, Math.round(Math.abs(ms) / 6e4));
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"}`;
  const h = Math.round(m / 60); if (h < 24) return `${h} hour${h === 1 ? "" : "s"}`;
  const d = Math.round(h / 24); return `${d} day${d === 1 ? "" : "s"}`;
};
/** The dark, dotted-underlined part of the status sentence. */
const Mark = ({ children }: { children: ReactNode }) => <span className="text-grey-900 underline decoration-grey-900/50 decoration-dotted decoration-[10%] underline-offset-[8%]">{children}</span>;

// ---------- Status: avatar, sentence, Pause

function Status({ p, canStart, onToggle }: { p: Pilot; canStart: boolean; onToggle: () => void }) {
  const on = p.enabled;
  const next = p.nextRunAt ? +new Date(p.nextRunAt) - Date.now() : null;
  return (
    <div className="flex flex-wrap items-center gap-8 max-sm:gap-x-4 max-sm:gap-y-5">
      <IrisAvatar mood={on ? "working" : "asleep"} size={72} className="shrink-0" />
      <div className="min-w-0 flex-1 font-[family-name:var(--font-title)] text-[20px] font-medium leading-7 tracking-[-0.03em] text-grey-500 max-sm:order-last max-sm:basis-full max-sm:text-[17px] max-sm:leading-6">
        <p className="flex flex-wrap items-center gap-x-2">
          <span className="flex items-center gap-1 font-semibold text-grey-900"><IrisMark className="size-6" />
            {on ? "Autopilot is on." : canStart ? "Autopilot is paused." : "Autopilot isn't set up yet."}</span>
          {on && <span>{p.todayCount} of {p.dailyLimit} applications today.</span>}
          {on && next !== null && <span className="flex items-center gap-1">Next search in <I.AlarmCheck className="size-6 text-grey-900" /><Mark>{span(next)}</Mark></span>}
          {!on && <span>{canStart ? "Nothing new is searched or sent." : "Add a job title in Preferences, then turn it on."}</span>}
        </p>
        {p.lastRunAt && <p>last ran <Mark>{span(Date.now() - +new Date(p.lastRunAt))}</Mark> ago</p>}
      </div>
      <Btn variant={on ? "outline" : "dark"} disabled={!on && !canStart} onClick={onToggle} className="shrink-0 max-sm:ml-auto">
        {on ? <><I.Pause />Pause</> : <><I.Play />Turn on</>}
      </Btn>
    </div>
  );
}

// ---------- Decision & Limits

/** An approval mode card: Purple/50 fill when chosen, a Grey/100 border when not. */
function Mode({ on, onClick, title, body, badge }: { on: boolean; onClick: () => void; title: string; body: string; badge?: string }) {
  return (
    <div role="radio" aria-checked={on} tabIndex={0} onClick={onClick} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onClick())}
      className={cn("flex w-full min-w-0 cursor-pointer flex-col gap-4 rounded-[24px] border p-6 max-md:rounded-[20px] max-md:p-5 transition-[background-color,border-color,transform] duration-200 outline-none active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-purple-200",
        on ? "border-transparent bg-purple-50" : "border-grey-100 hover:bg-grey-25")}>
      <div className="flex items-start justify-between">
        <img src="/icons/file-check-duotone.svg" alt="" className="size-8" draggable={false} />
        <span className="grid size-5 place-items-center">
          <AnimatePresence initial={false} mode="popLayout">
            {on
              ? <motion.span key="on" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ duration: 0.16 }} className="block text-purple-400"><I.CheckCircleFill className="size-5" /></motion.span>
              : <motion.span key="off" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className="size-[17px] rounded-full border-[1.5px] border-grey-200" />}
          </AnimatePresence>
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <div className="ts-sm-bold flex items-center gap-2 py-0.5 text-grey-900">{title}
          {badge && <span className="ts-sm flex h-6 items-center rounded-[6px] bg-purple-50 px-1.5 text-purple-600">{badge}</span>}</div>
        <p className="ts-sm text-grey-500">{body}</p>
      </div>
    </div>
  );
}

const STOPS = [3, 5, 8, 10, 12, 15, 20, 25, 30, 40];
const nearest = (v: number) => STOPS.reduce((b, s, i) => (Math.abs(s - v) < Math.abs(STOPS[b] - v) ? i : b), 0);

/**
 * The daily limit as ten stops on a Grey/50 track. The white fill runs from the start to the chosen stop and
 * ends in a grip; stops past it show as dots. Click a stop, drag along the track, or use the arrow keys.
 */
function LimitTrack({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const k = nearest(value);
  const track = useRef<HTMLDivElement>(null);
  const pick = (clientX: number) => {
    const r = track.current?.getBoundingClientRect(); if (!r) return;
    const i = Math.min(STOPS.length - 1, Math.max(0, Math.floor(((clientX - r.left) / r.width) * STOPS.length)));
    if (STOPS[i] !== value) onChange(STOPS[i]);
  };
  return (
    <div className="rounded-[16px] bg-grey-50 py-1 pl-1 pr-6">
      <div ref={track} role="slider" tabIndex={0} aria-label="Daily limit" aria-valuemin={STOPS[0]} aria-valuemax={STOPS[STOPS.length - 1]} aria-valuenow={STOPS[k]}
        aria-valuetext={`${STOPS[k]} applications a day`}
        onKeyDown={(e) => {
          const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
          if (d) { e.preventDefault(); onChange(STOPS[Math.min(STOPS.length - 1, Math.max(0, k + d))]); }
        }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pick(e.clientX); }}
        onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e.clientX); }}
        className="relative grid h-[25px] cursor-pointer touch-none select-none grid-cols-10 rounded-[12px] outline-none focus-visible:ring-2 focus-visible:ring-purple-200">
        <motion.div aria-hidden className="absolute inset-y-0 left-0 flex items-center justify-end rounded-[12px] bg-white px-2 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
          initial={false} animate={{ width: `${((k + 1) / STOPS.length) * 100}%` }} transition={{ type: "spring", stiffness: 520, damping: 42 }}>
          <span className="h-[17px] w-1 rounded-[10px] bg-grey-100" />
        </motion.div>
        {STOPS.map((s, i) => (
          <span key={s} className="relative grid place-items-center">
            <motion.span className="size-2 rounded-full bg-grey-200" initial={false} animate={{ opacity: i > k ? 1 : 0, scale: i > k ? 1 : 0.5 }} transition={{ duration: 0.15 }} />
          </span>
        ))}
      </div>
    </div>
  );
}

function Decision({ draft, setDraft, hasMax, upgrade }: { draft: Pilot; setDraft: (p: Pilot) => void; hasMax: boolean; upgrade: ReturnType<typeof useUpgrade> }) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Head title="How much Iris decides" lead="Change this any time. Everything Iris sends is in Applications, with the exact answers it gave." />
        <div role="radiogroup" aria-label="Approval mode" className="grid max-w-[844px] grid-cols-2 gap-3 max-sm:grid-cols-1">
          <Mode on={draft.mode === "review"} onClick={() => setDraft({ ...draft, mode: "review" })}
            title="I approve every application" body="Iris finds roles and lists them in Matches. Nothing is sent until you press Apply." />
          <Mode on={draft.mode === "auto"} badge={hasMax ? undefined : "Max"}
            onClick={() => (hasMax ? setDraft({ ...draft, mode: "auto" }) : upgrade({ need: "max", why: "Auto-send is on Max. Iris sends matches above your fit score without waiting, and still holds everything below it for you." }))}
            title="Apply to strong matches on its own" body="Iris sends anything at or above your fit score. Everything below still waits for you." />
        </div>
        {draft.mode === "auto" && (
          <div className="max-w-[844px]"><Row label="Minimum fit score" hint="Matches below this wait in Matches for you.">
            <Range label="Minimum fit score" value={draft.autoThreshold} min={70} max={95} onChange={(v) => setDraft({ ...draft, autoThreshold: v })} format={(v) => `${v}% fit`} />
          </Row></div>
        )}
      </div>
      <hr className="border-grey-50" />
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Head title="Daily limit" lead="Fewer, better applications get more replies. Most people land between 10 and 20." className="min-w-[240px] flex-1" />
          <span className="shrink-0 text-[18px] font-semibold leading-6 tracking-[-0.02em] text-grey-900 tabular-nums"><TextMorph>{`${STOPS[nearest(draft.dailyLimit)]} applications/day`}</TextMorph></span>
        </div>
        <LimitTrack value={draft.dailyLimit} onChange={(v) => setDraft({ ...draft, dailyLimit: v })} />
      </div>
    </div>
  );
}

function Head({ title, lead, className }: { title: string; lead: string; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <h2 className="ts-md-bold text-grey-900">{title}</h2>
      <p className="ts-sm text-grey-400">{lead}</p>
    </div>
  );
}

// ---------- Page

type Tab = "preferences" | "exceptions" | "decision";

export default function Autopilot() {
  const qc = useQueryClient();
  const pilot = useQuery({ queryKey: ["autopilot"], queryFn: api.autopilot });
  const hasPro = useHasPlan("pro");
  const hasMax = useHasPlan("max");
  const upgrade = useUpgrade();
  const resumes = useResumes();
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState<Pilot | null>(null);
  // Pausing or resuming refreshes the saved rules; keep any unsaved edits and take only the run status from it.
  useEffect(() => {
    const d = pilot.data; if (!d) return;
    setDraft((cur) => (cur ? { ...cur, enabled: d.enabled, todayCount: d.todayCount, nextRunAt: d.nextRunAt, lastRunAt: d.lastRunAt } : d));
  }, [pilot.data]);

  const save = useMutation({
    mutationFn: (p: Partial<Pilot>) => api.patchAutopilot(p),
    onSuccess: (d) => { qc.setQueryData(["autopilot"], d); qc.invalidateQueries({ queryKey: ["matches"] }); },
    onError: () => toast.error("Couldn't save your rules"),
  });

  if (!draft || !pilot.data) {
    return <Page title="Autopilot" action={<ApplyButton />} className="mx-auto w-full max-w-[1340px]"><Shimmer className="h-[72px]" /><Shimmer className="h-80" /></Page>;
  }

  const p = pilot.data;
  const t = draft.targets;
  const setT = (patch: Partial<Pilot["targets"]>) => setDraft({ ...draft, targets: { ...t, ...patch } });
  const dirty = JSON.stringify({ ...draft, enabled: 0 }) !== JSON.stringify({ ...p, enabled: 0 });
  const canStart = p.targets.titles.length > 0;
  const tab = (params.get("tab") as Tab | null) ?? (canStart ? "decision" : "preferences");
  const setTab = (v: Tab) => setParams((s) => { s.set("tab", v); return s; }, { replace: true });
  const toggle = () => {
    const on = !p.enabled;
    if (on && !hasPro) return upgrade({ need: "pro", why: "Autopilot is on Pro. Iris searches every day with your rules and lists what fits for you to approve." });
    save.mutate({ ...p, enabled: on });
    toast(on ? "Autopilot is on" : "Autopilot paused. Nothing new will be sent.");
  };
  const exceptions = t.excludeCompanies.length + t.excludeKeywords.length;

  return (
    <Page title="Autopilot" action={<ApplyButton />} className="mx-auto w-full max-w-[1340px] pb-28">
      <div className="flex flex-col gap-8">
        <Status p={p} canStart={canStart} onToggle={toggle} />
        <hr className="border-grey-50" />
        <Tabs value={tab} onChange={setTab} tabs={[
          { value: "preferences", label: "Preferences", count: t.titles.length },
          { value: "exceptions", label: "Exceptions", count: exceptions },
          { value: "decision", label: "Decision & Limits" },
        ]} />
        {/* Tabs get switched often, so the new one shows at once with a short fade and no wait for the old one to leave. */}
        <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.12, ease: "easeOut" }}>
            {tab === "decision" && <Decision draft={draft} setDraft={setDraft} hasMax={hasMax} upgrade={upgrade} />}

            {tab === "preferences" && (
              <Section title="What to look for" lead="Iris searches with these every day and scores each role against them and your resume." className="max-w-[960px]">
                <Row label="Job titles" hint="Iris searches job boards for each title and its close variants, like Senior or II. Pick from the list so the spelling is right.">
                  <SuggestTags label="Job titles" value={t.titles} onChange={(v) => setT({ titles: v })} placeholder="Start typing a job title" options={JOB_TITLES}
                    popular={[...new Set(JOB_TITLES.filter((x) => t.titles.some((y) => category(y) === category(x)))
                      .concat(["Product Designer", "Software Engineer", "Product Manager", "Data Analyst", "UX Researcher"]))]}
                    describe={(v) => category(v)} note="Iris also matches close variants of each title, like “Product Designer II”." />
                </Row>
                <Row label="Locations" hint="A whole country, a city, or Remote.">
                  <SuggestTags label="Locations" value={t.locations} onChange={(v) => setT({ locations: v })} placeholder="Remote, a country or a city" options={PLACES}
                    popular={POPULAR_PLACES}
                    icon={(v) => <PlaceIcon label={v} />}
                    describe={describePlace} />
                </Row>
                <Row label="Work arrangement">
                  <Toggles value={t.arrangements} onChange={(v) => setT({ arrangements: v as Arrangement[] })} options={[{ value: "remote", label: "Remote" }, { value: "hybrid", label: "Hybrid" }, { value: "in_office", label: "In office" }]} />
                </Row>
                <Row label="Seniority">
                  <Toggles value={t.seniority} onChange={(v) => setT({ seniority: v as Seniority[] })} options={[{ value: "junior", label: "Junior" }, { value: "mid", label: "Mid" }, { value: "senior", label: "Senior" }, { value: "lead", label: "Lead" }]} />
                </Row>
                <Row label="Minimum salary" hint="Roles that list less are skipped. Unlisted salaries still show, marked.">
                  <div className="max-w-[360px]">
                    <MoneyInput currency={t.currency} onCurrency={(c) => setT({ currency: c })} amount={t.salaryFloor} onAmount={(n) => setT({ salaryFloor: n })} placeholder="90,000" />
                  </div>
                </Row>
                <Row label="Posted within">
                  <Segment label="Posted within" value={String(t.postedWithinDays)} onChange={(v) => setT({ postedWithinDays: +v })} options={["3", "7", "14", "30"].map((d) => ({ value: d, label: `${d} days` }))} />
                </Row>
                <Row label="Visa sponsorship" hint="Skip roles that say they can't sponsor.">
                  <label className="ts-sm flex h-[38px] items-center gap-3 text-grey-900">
                    <Switch label="I need visa sponsorship" checked={t.needsSponsorship} onChange={(v) => setT({ needsSponsorship: v })} />I need sponsorship
                  </label>
                </Row>
                <Row label="Resume to send" hint="Iris tailors the summary and skills for each role. Your work history is never changed.">
                  <div className="max-w-[360px]"><ResumeSelect value={draft.resumeId} onChange={(id) => setDraft({ ...draft, resumeId: id })} resumes={resumes.data} /></div>
                </Row>
              </Section>
            )}

            {tab === "exceptions" && (
              <Section title="Never apply to" lead="Your current employer, places you've already been through, anything you'd rather not see." className="max-w-[960px]">
                <Row label="Companies"><TagInput label="Excluded companies" value={t.excludeCompanies} onChange={(v) => setT({ excludeCompanies: v })} placeholder="Company name" /></Row>
                <Row label="Words in the posting"><TagInput label="Excluded keywords" value={t.excludeKeywords} onChange={(v) => setT({ excludeKeywords: v })} placeholder="unpaid, commission only…" /></Row>
                <p className="ts-sm flex items-start gap-2 rounded-[10px] bg-sky-50 px-3 py-2.5 text-sky-700 [&_svg]:size-4 [&_svg]:shrink-0">
                  <span className="mt-0.5 flex text-sky-500"><I.Bulb /></span>Iris never applies to the same role twice, and won't send more than two applications to one company in 30 days.
                </p>
              </Section>
            )}
        </motion.div>
      </div>

      <SaveBar show={dirty} saving={save.isPending} onDiscard={() => setDraft(p)}
        onSave={() => save.mutate(draft, { onSuccess: () => toast("Rules saved. They apply from the next search.") })} />
    </Page>
  );
}
