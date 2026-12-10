import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight, BriefcaseBusiness, CalendarDays, ChartNoAxesColumn, Mail, Chrome, FileText, Link2, MessageCircleReply, MousePointerClick, PenLine, Plus, Search, Sparkles, Users,
} from "@/ui/icons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ApplicationRow, JobRow } from "@/components/rows";
import { sampleApps, sampleJobs, sampleLetter, sampleMail, sampleMatches } from "@/components/sample";
import { FitScore } from "@/pages/app/Matches";
import { MAIL_KIND } from "@/pages/app/Inbox";
import { useBuild } from "@/lib/build";
import { AutopilotLoop, BuildPill, FeatureGrid, PainSection, PricingGrid, TrustSection } from "./sections";
import { CompanyBadge, Pill } from "@/ui";
import { buttonClass, cn, LinkButton, Mark, Rise, Wordmark } from "@/ui";

// ---------- Hero sentence: each highlighted word cycles, and drives the product view below.
type View = "search" | "applications" | "letter" | "replies" | "matches" | "inbox";
type Option = { word: string; icon: ReactNode; view: View };
type Slots = { lead: string; options: Option[] }[];
const primarySlots: Slots = [
  { lead: "finds your", options: [
    { word: "next role", icon: <Search />, view: "search" },
    { word: "remote jobs", icon: <BriefcaseBusiness />, view: "search" },
  ] },
  { lead: "fills in the", options: [
    { word: "applications", icon: <MousePointerClick />, view: "applications" },
    { word: "cover letter", icon: <PenLine />, view: "letter" },
  ] },
  { lead: "and tracks every", options: [
    { word: "reply", icon: <MessageCircleReply />, view: "replies" },
    { word: "interview", icon: <Users />, view: "replies" },
  ] },
];
// Suggested build: the sentence describes Autopilot instead of manual applying.
const suggestedSlots: Slots = [
  { lead: "finds your", options: [
    { word: "best matches", icon: <Search />, view: "matches" },
    { word: "remote roles", icon: <BriefcaseBusiness />, view: "matches" },
  ] },
  { lead: "applies to the", options: [
    { word: "ones you approve", icon: <MousePointerClick />, view: "applications" },
    { word: "strong fits", icon: <Sparkles />, view: "applications" },
  ] },
  { lead: "and reads every", options: [
    { word: "reply", icon: <MessageCircleReply />, view: "inbox" },
    { word: "interview invite", icon: <Users />, view: "inbox" },
  ] },
];
const TILT = [-7, 6, -5];
const STEP_MS = 2600;
const PAUSE_MS = 9000;

function Chip({ option, tilt, active, onClick }: { option: Option; tilt: number; active: boolean; onClick: () => void }) {
  return (
    <motion.button layout type="button" onClick={onClick} aria-label={`${option.word}: show another`}
      transition={{ type: "spring", stiffness: 380, damping: 30 }} whileTap={{ scale: 0.97 }}
      className="group relative ml-[0.18em] inline-flex items-center pl-[1.6em] pr-[0.32em] align-baseline">
      <span aria-hidden className={cn("absolute inset-x-0 top-1/2 h-[calc(1.1em+4px)] -translate-y-[46%] rounded-[0.3em] transition-colors duration-200",
        active ? "bg-iris-soft" : "bg-ink/[0.05] group-hover:bg-ink/[0.08]")} />
      <span aria-hidden className="absolute left-[0.06em] top-1/2 -mt-[0.68em] size-[1.34em]">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={option.word}
            className="absolute inset-0 grid place-items-center rounded-[0.32em] bg-card text-iris-ink shadow-[0_2px_6px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.05)] [&_svg]:size-[0.7em]"
            initial={{ scale: 0.4, rotate: tilt - 30, opacity: 0 }} animate={{ scale: 1, rotate: tilt, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 520, damping: 16, mass: 0.8 }}>
            {option.icon}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="relative inline-grid">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={option.word} className={cn("inline-block whitespace-nowrap", active && "text-iris-ink")}
            initial={{ opacity: 0, y: "0.45em", filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: "-0.45em", filter: "blur(6px)" }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
            {option.word}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.button>
  );
}

function useSentence(slots: Slots) {
  const [pick, setPick] = useState([0, 0, 0]);
  const [focus, setFocus] = useState(1);
  const [hold, setHold] = useState(false);
  const pause = useRef(0);
  const turn = useRef(0);
  const reduce = useReducedMotion();
  const advance = (i: number) => { setPick((p) => p.map((v, k) => (k === i ? (v + 1) % slots[i].options.length : v))); setFocus(i); };
  useEffect(() => {
    if (reduce || hold) return;
    const id = setInterval(() => {
      if (pause.current > 0) { pause.current -= 1; return; }
      if (document.hidden) return;
      advance(turn.current % slots.length); turn.current += 1;
    }, STEP_MS);
    return () => clearInterval(id);
  }, [reduce, hold]);
  const click = (i: number) => { pause.current = Math.ceil(PAUSE_MS / STEP_MS); turn.current = i + 1; advance(i); };
  return { pick, focus, click, setHold, view: slots[focus].options[pick[focus]].view };
}

// ---------- Product preview: the real app rows in a quiet window.
function Window({ children, onHover, view }: { children: ReactNode; onHover: (h: boolean) => void; view: View }) {
  const suggested = useBuild() === "suggested";
  const nav = suggested
    ? [[Search, "Matches", "matches"], [BriefcaseBusiness, "Applications", "applications"], [Mail, "Inbox", "inbox"], [CalendarDays, "Interviews", "-"]] as const
    : [[Search, "Job search", "search"], [BriefcaseBusiness, "Applications", "applications|replies"], [FileText, "Cover letters", "letter"], [ChartNoAxesColumn, "Analytics", "-"]] as const;
  const crumb = { search: "Job search", applications: "Applications", letter: "Cover letters", replies: "Applications / Interviewing", matches: "Matches", inbox: "Inbox" }[view];
  return (
    <div onMouseEnter={() => onHover(true)} onMouseLeave={() => onHover(false)}
      className="overflow-hidden rounded-[20px] bg-card text-left shadow-[var(--shadow-app),0_40px_80px_-40px_rgba(0,0,0,0.25)]">
      <div className="grid min-h-[380px] grid-cols-[200px_1fr] max-md:grid-cols-1">
        <aside className="border-r border-line bg-side px-3 py-3.5 max-md:hidden">
          <div className="flex items-center gap-2.5 px-1.5">
            <span className="grid size-6 place-items-center rounded-md bg-ink"><Mark className="size-4" /></span>
            <span className="text-[14px] font-semibold">Iris</span>
          </div>
          <ul className="mt-4 grid gap-px text-[13.5px] font-medium">
            {nav.map(([Icon, label, v]) => (
              <li key={label} className={cn("flex h-8 items-center gap-2.5 rounded-lg px-2 [&_svg]:size-[18px] [&_svg]:text-ink/55", v.split("|").includes(view) ? "bg-ink/[0.06] text-ink" : "text-ink/70")}><Icon />{label}</li>
            ))}
          </ul>
          {!suggested && <>
          <div className="t-label mt-5 px-2">Views</div>
          <ul className="mt-1.5 grid gap-px text-[13.5px] text-ink/70">
            {[["Needs you", "#d27a16"], ["Interviewing", "#3a6df0"], ["Offers", "#2a9450"]].map(([l, c]) => (
              <li key={l} className="flex h-8 items-center gap-2.5 px-2"><span className="grid size-[18px] place-items-center"><span className="size-2 rounded-full" style={{ background: c }} /></span>{l}</li>
            ))}
          </ul>
          </>}
        </aside>
        <div className="min-w-0">
          <div className="flex h-11 items-center border-b border-line px-5 text-[13.5px] text-ink/70">{crumb}</div>
          <div className="relative p-4 sm:p-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

function Preview({ view }: { view: View }) {
  // Remount on each view and fade in. (An exit-then-enter swap stalled when the sentence advanced mid-transition.)
  const fade = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const } };
  return (
    <>
      {view === "search" && (
        <motion.div key="search" {...fade}>
          <div className="mb-3 flex h-9 items-center gap-2 rounded-[10px] border border-line-2 bg-card px-3 text-[14px] text-ink/70 shadow-[var(--shadow-xs)]">
            <Search className="size-4 text-ink/40" />Product designer <span className="text-ink/35">· Remote</span>
          </div>
          <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">{sampleJobs.map((j) => <JobRow key={j.title + j.companyName} job={j} />)}</div>
        </motion.div>
      )}
      {(view === "applications" || view === "replies") && (
        <motion.div key={view} {...fade}>
          <div className="mb-3 flex items-baseline justify-between">
            <div className="text-[15px] font-medium">{view === "replies" ? "Replies" : "Applications"}</div>
            <div className="text-[12.5px] text-ink/45">{view === "replies" ? "1 interview · 1 offer" : "2 in progress · 1 needs you"}</div>
          </div>
          <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
            {(view === "replies" ? [...sampleApps].sort((a) => (a.responseStatus === "none" ? 1 : -1)) : sampleApps).map((a) => <ApplicationRow key={a.id} app={a} />)}
          </div>
        </motion.div>
      )}
      {view === "matches" && (
        <motion.div key="matches" {...fade}>
          <div className="mb-3 flex items-baseline justify-between"><div className="text-[15px] font-medium">Matches</div><div className="text-[12.5px] text-ink/45">Found this morning · 4 to review</div></div>
          <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
            {sampleMatches.map((m) => (
              <div key={m.id} className="grid grid-cols-[auto_minmax(0,1fr)_64px_auto] items-center gap-3 px-4 py-3">
                <CompanyBadge name={m.companyName} />
                <div className="min-w-0"><div className="truncate text-[14px]">{m.title}</div><div className="truncate text-[13px] text-ink/50">{m.companyName} · {m.location}{m.salary ? ` · ${m.salary}` : ""}</div></div>
                <FitScore fit={m.fit} />
                <span className="inline-flex h-7 items-center rounded-[10px] bg-ink px-2.5 text-[13px] font-medium text-white">Apply</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
      {view === "inbox" && (
        <motion.div key="inbox" {...fade}>
          <div className="mb-3 flex items-baseline justify-between"><div className="text-[15px] font-medium">Inbox</div><div className="text-[12.5px] text-ink/45">Read from your email · tracker updated</div></div>
          <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
            {sampleMail.map((m) => (
              <div key={m.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
                <CompanyBadge name={m.companyName} />
                <div className="min-w-0"><div className="truncate text-[14px]">{m.subject}</div><div className="flex items-center gap-1.5 truncate text-[12.5px] text-ink/50"><Sparkles className="size-3.5 text-iris" />{m.effect}</div></div>
                <Pill tone={MAIL_KIND[m.kind].tone} icon={MAIL_KIND[m.kind].icon}>{MAIL_KIND[m.kind].label}</Pill>
              </div>
            ))}
          </div>
        </motion.div>
      )}
      {view === "letter" && (
        <motion.div key="letter" {...fade} className="mx-auto max-w-[520px]">
          <div className="mb-3 text-[12.5px] text-ink/45">{sampleLetter.jobTitle} · {sampleLetter.companyName}</div>
          <div className="whitespace-pre-line rounded-xl border border-line bg-card p-5 text-[14px] leading-[1.65] text-ink/80 shadow-[var(--shadow-card)]">{sampleLetter.coverLetter}</div>
        </motion.div>
      )}
    </>
  );
}

// ---------- Page
const ways = [
  { icon: <MousePointerClick />, title: "Inside Iris, click apply", body: "Search for open roles and start an application without rebuilding your information from scratch." },
  { icon: <Link2 />, title: "Found one online? Paste the link", body: "Bring a job URL from any site. Iris reads the role and starts the same application." },
];
const steps = [
  ["Reads the job", "Iris pulls in the role, the company, and what the application asks for."],
  ["Matches your profile", "Your resume, work history, links and preferences are the source of truth."],
  ["Fills in the application", "Forms are completed and role-specific questions answered from your information."],
  ["Writes the cover letter", "A letter written for this role, not a recycled template."],
  ["Tracks what happened", "Every application and reply lands in your tracker on its own."],
];
const suggestedFaqs: [string, string][] = [
  ["Will Iris apply to things I wouldn't?", "Not unless you let it. Every match waits for your approval by default. On Max you can let Iris send matches above a fit score you choose, and everything below still waits for you."],
  ["What happens when a form asks something new?", "Iris pauses that one application and asks you. Your answer goes into your answer bank and is reused, so you're never asked twice."],
  ["Does connecting my email let Iris send mail?", "No. Access is read-only, and Iris only keeps emails from companies you applied to. Disconnect any time and it deletes what it read."],
  ["What counts toward my monthly limit?", "Only applications Iris actually submits. Failed, cancelled or skipped ones don't count."],
  ["Can I cancel?", "Yes, from Settings at any time. You keep your plan until the end of the period, and your tracker stays on Free."],
];
const faqs: [string, string][] = [
  ["What does Iris need from me?", "Your resume and a short application profile: contact details, where you can work, and a few common questions forms ask. You set it up once."],
  ["Can I apply to jobs I found somewhere else?", "Yes. Paste the link to any posting and Iris runs the same application as it does for roles you find inside Iris."],
  ["What if a form asks something Iris can't answer?", "It pauses and asks you. Answer once in Iris and it carries on from where it stopped."],
  ["Can I see what was sent?", "Every finished application keeps the answers, the cover letter and the resume that went with it."],
  ["Is there a Chrome extension?", "Yes. On a job page it fills supported fields from your profile and drafts answers, and you review before submitting."],
];

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const list = useBuild() === "suggested" ? suggestedFaqs : faqs;
  return (
    <ul className="border-t border-line">
      {list.map(([q, a], i) => (
        <li key={q} className="border-b border-line">
          <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}
            className="flex w-full items-center justify-between gap-6 py-5 text-left text-[16px] font-medium tracking-[-0.01em]">
            {q}
            <motion.span animate={{ rotate: open === i ? 45 : 0 }} transition={{ type: "spring", stiffness: 420, damping: 30 }}><Plus className="size-5 text-ink/40" /></motion.span>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                <p className="max-w-[600px] pb-6 text-[15px] leading-[1.6] text-ink/55">{a}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </li>
      ))}
    </ul>
  );
}

function Steps() {
  const [hover, setHover] = useState<number | null>(null);
  return (
    <ol className="grid gap-1" onMouseLeave={() => setHover(null)}>
      {steps.map(([t, b], i) => (
        <li key={t} onMouseEnter={() => setHover(i)} className="relative grid grid-cols-[40px_1fr] gap-4 rounded-2xl p-4 sm:grid-cols-[40px_220px_1fr] sm:items-baseline">
          {hover === i && <motion.span layoutId="step-hover" className="absolute inset-0 rounded-2xl bg-card shadow-[var(--shadow-xs)] ring-1 ring-line" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
          <span className="relative grid h-[22px] w-7 place-items-center self-center rounded-md bg-iris-soft text-[11.5px] font-medium tabular-nums text-iris-ink sm:self-baseline">0{i + 1}</span>
          <h3 className="relative text-[15px] font-medium">{t}</h3>
          <p className="relative col-start-2 text-[14px] leading-[1.55] text-ink/55 sm:col-start-3">{b}</p>
        </li>
      ))}
    </ol>
  );
}

export function MarketingNav() {
  const suggested = useBuild() === "suggested";
  return (
    <header className="load [--d:0] [--rise:-8px] [--blur:0px] absolute inset-x-0 top-0 z-30 flex h-20 items-center justify-between px-5 sm:px-8">
      <Link to="/" aria-label="Iris home" className="rounded-lg"><Wordmark className="h-[22px]" /></Link>
      <nav aria-label="Main" className="flex items-center gap-1">
        <a href="/#how" className="rounded-lg px-3 py-1.5 text-[14px] font-medium text-ink/55 transition-colors hover:text-ink max-sm:hidden">How it works</a>
        {suggested
          ? <Link to="/pricing" className="rounded-lg px-3 py-1.5 text-[14px] font-medium text-ink/55 transition-colors hover:text-ink max-sm:hidden">Pricing</Link>
          : <a href="/#extension" className="rounded-lg px-3 py-1.5 text-[14px] font-medium text-ink/55 transition-colors hover:text-ink max-sm:hidden">Extension</a>}
        <Link to="/demo" className="rounded-lg px-3 py-1.5 text-[14px] font-medium text-ink/55 transition-colors hover:text-ink max-sm:hidden">Demo</Link>
        <Link to="/login" className="rounded-lg px-3 py-1.5 text-[14px] font-medium text-ink/55 transition-colors hover:text-ink">Log in</Link>
        <LinkButton to="/signup" size="sm" className="ml-1">{suggested ? "Start free" : "Start applying"}</LinkButton>
      </nav>
    </header>
  );
}

export default function Home() {
  const build = useBuild();
  const suggested = build === "suggested";
  const slots = suggested ? suggestedSlots : primarySlots;
  const s = useSentence(slots);
  return (
    <div className="relative min-h-svh overflow-x-clip">
      <MarketingNav />
      <main>
        <section className="px-5 pt-36 sm:px-8">
          <div className="load [--d:0] flex justify-center"><Mark className="size-[72px]" /></div>
          <h1 className="load [--d:1] t-hero mx-auto mt-12 max-w-[900px] text-center">
            Iris{" "}
            {slots.map((slot, i) => (
              <span key={slot.lead}>
                {i > 0 && " "}{slot.lead}
                <span className="whitespace-nowrap">
                  <Chip option={slot.options[s.pick[i]]} tilt={TILT[i]} active={s.focus === i} onClick={() => s.click(i)} />
                  {i === slots.length - 1 ? "." : ","}
                </span>
              </span>
            ))}
          </h1>
          <p className="load [--d:2] mx-auto mt-6 max-w-[500px] text-center text-[16px] leading-[1.55] text-ink/55">
            {suggested ? "Tell Iris what you're looking for once. It searches every day, applies to what you approve, and keeps track of every reply."
              : "One-click apply to jobs in Iris, or paste the link to one you found online. Iris handles the rest."}
          </p>
          <div className="load [--d:3] mt-9 flex flex-wrap items-center justify-center gap-3">
            <LinkButton to="/signup" size="lg">{suggested ? "Start free" : "Start applying"} <ArrowRight /></LinkButton>
            <a href="#how" className={buttonClass("outline", "lg")}>See how it works</a>
          </div>
          <div className="load [--d:4] [--rise:24px] mx-auto mt-16 w-full max-w-[1040px]">
            <Window onHover={s.setHold} view={s.view}><Preview view={s.view} /></Window>
            <p className="mt-4 text-center text-[14px] text-ink/40">Click a highlighted word to see that part of Iris.</p>
          </div>
        </section>

        {suggested ? (
          <>
            <AutopilotLoop />
            <TrustSection />
          </>
        ) : (
          <>
            <PainSection />
        <section className="mx-auto max-w-[1040px] px-5 pt-40 sm:px-8">
          <Rise className="mb-12 text-center">
            <h2 className="t-h2">Two ways in. Same result.</h2>
          </Rise>
          <div className="grid border-y border-line md:grid-cols-2">
            {ways.map((w, i) => (
              <Rise key={w.title} delay={i * 0.06} className="border-line px-2 py-10 md:px-10 md:[&:not(:last-child)]:border-r max-md:[&:not(:last-child)]:border-b">
                <span className="grid size-9 place-items-center rounded-[10px] border border-line-2 bg-card text-ink/70 shadow-[var(--shadow-xs)] [&_svg]:size-5">{w.icon}</span>
                <h3 className="mt-5 text-[17px] font-medium tracking-[-0.015em]">{w.title}</h3>
                <p className="mt-2 max-w-[400px] text-[14.5px] leading-[1.55] text-ink/55">{w.body}</p>
              </Rise>
            ))}
          </div>
        </section>

            <FeatureGrid />
        <section id="how" className="mx-auto max-w-[860px] scroll-mt-24 px-5 pt-40 sm:px-8">
          <Rise className="mb-10 text-center">
            <h2 className="t-h2">After you click apply</h2>
            <p className="mx-auto mt-3 max-w-[460px] text-[16px] text-ink/55">The boring part becomes a process you don&apos;t have to run.</p>
          </Rise>
          <Rise><Steps /></Rise>
        </section>

          </>
        )}

        <section id="extension" className="mx-auto max-w-[640px] scroll-mt-24 px-5 pt-40">
          <Rise>
            <div className="rounded-[20px] bg-card p-8 shadow-[var(--shadow-app)] sm:p-10">
              <span className="grid size-10 place-items-center rounded-[10px] border border-line-2 bg-card text-ink/70 shadow-[var(--shadow-xs)] [&_svg]:size-5"><Chrome /></span>
              <h2 className="mt-6 text-[24px] font-semibold leading-[1.2] tracking-[-0.025em]">When the application needs you</h2>
              <p className="mt-3 text-[15px] leading-[1.6] text-ink/55">
                Already on the job page? Iris can meet you there. The extension scans the form, fills supported fields from your
                profile, drafts tailored answers, and lets you review everything before you submit.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="https://chromewebstore.google.com/detail/iris/gkafmplebnbdnnbdafgfcnejfmaehhoj" target="_blank" rel="noreferrer"
                  className={buttonClass("solid", "lg")}>
                  <Chrome className="size-4" />Add to Chrome
                </a>
                <span className="text-[14px] text-ink/45">Uses your Iris profile</span>
              </div>
            </div>
          </Rise>
        </section>

        {suggested && <PricingGrid id="pricing" />}

        <section className="mx-auto max-w-[720px] px-5 pt-40">
          <Rise className="mb-10 text-center"><h2 className="t-h2">Questions</h2></Rise>
          <Rise><Faq /></Rise>
        </section>

        <section className="px-5 pt-40 text-center">
          <Rise>
            <Mark className="mx-auto size-14" />
            <h2 className="t-display mx-auto mt-8 max-w-[640px]">Less applying.</h2>
            <p className="mx-auto mt-3 max-w-[420px] text-[16px] text-ink/55">{suggested ? "Set your search once. Ten applications a month are free." : "Set up your profile once. Iris takes it from there."}</p>
            <div className="mt-9 flex justify-center"><LinkButton to="/signup" size="lg"><Sparkles />{suggested ? "Start free" : "Start applying"}</LinkButton></div>
          </Rise>
        </section>
      </main>
      <MarketingFooter />
      <BuildPill />
    </div>
  );
}

export function MarketingFooter() {
  return (
    <footer className="mx-auto w-full max-w-[1120px] px-5 pb-12 pt-32 sm:px-8">
      <div className="flex flex-col gap-8 border-t border-line pt-8 text-[14px] sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-[340px]">
          <Wordmark className="h-5" />
          <p className="mt-3 text-ink/45">Automated job applications. Less applying, more hearing back.</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-10 gap-y-2">
          <li><a href="/#how" className="text-ink/55 transition-colors hover:text-ink">How it works</a></li>
          <li><Link to="/signup" className="text-ink/55 transition-colors hover:text-ink">Sign up</Link></li>
          <li><a href="/#extension" className="text-ink/55 transition-colors hover:text-ink">Extension</a></li>
          <li><Link to="/login" className="text-ink/55 transition-colors hover:text-ink">Log in</Link></li>
          <li><Link to="/privacy" className="text-ink/55 transition-colors hover:text-ink">Privacy</Link></li>
          <li><Link to="/terms" className="text-ink/55 transition-colors hover:text-ink">Terms</Link></li>
        </ul>
      </div>
      <div className="mt-10 text-[13px] text-ink/35">© 2026 Iris</div>
    </footer>
  );
}
