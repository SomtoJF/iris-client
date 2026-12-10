// The Suggested build's landing page, in the app's own design language (Figma Section 2 tokens, ts-* styles,
// r10 controls, Grey/100 hairlines, Purple/400 accent). There's no landing frame in Figma; the structure takes
// its cue from hoplite.sh: a quiet left-aligned hero, a large framed product shot, an inputs → work → results
// diagram, three cards with real UI in them, a dark trust panel, and a footer that ends on a big faint wordmark.
// Every piece of "product" on the page is built from the same components the app uses.
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { TextMorph } from "torph/react";
import { Link } from "react-router";
import { PLANS, type Interval } from "@/components/billing";
import { companyTint } from "@/lib/format";
import { Rise } from "@/ui";
import { APP_STATUS, AutopilotStrip, cn, Detail, IrisMark, MAIL, PanelSection, Pill, TableHead, Tabs } from "./ui";
import * as I from "./icons";

// ---------- Small pieces

/** Company initial on its tint. The sample companies are fictional, so no logo lookup (it would hit real domains). */
export function Mono({ name, size = 32 }: { name: string; size?: 20 | 24 | 32 }) {
  const t = companyTint(name);
  return <span aria-hidden className="grid shrink-0 place-items-center font-semibold" style={{ width: size, height: size, borderRadius: size === 20 ? 5 : 8, background: t.bg, color: t.fg, fontSize: size * 0.42 }}>{name[0]}</span>;
}

const BTN = "ts-sm inline-flex h-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] px-3.5 transition-[background-color,transform] duration-150 active:scale-[0.98] [&_svg]:size-4";
export const DARK = cn(BTN, "bg-grey-900 text-white hover:bg-black");
export const OUTLINE = cn(BTN, "border border-grey-100 bg-white text-grey-900 hover:bg-grey-25 [&_svg]:text-grey-500");

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-1.5", className)}>
      <IrisMark className="size-5" />
      <span className="font-[family-name:var(--font-title)] text-[18px] font-bold leading-5 tracking-[-0.01em] text-grey-900">iris</span>
    </span>
  );
}

/** Section opener, left-aligned like the app's page titles. */
function Head({ title, lead, link }: { title: ReactNode; lead?: ReactNode; link?: ReactNode }) {
  return (
    <Rise className="mb-10 max-w-[620px]">
      <h2 className="text-balance font-[family-name:var(--font-title)] text-[36px] font-semibold leading-[42px] tracking-[-0.03em] text-grey-900 max-sm:text-[28px] max-sm:leading-[34px]">{title}</h2>
      {lead && <p className="ts-md mt-3 text-pretty font-normal tracking-[-0.01em] text-grey-500">{lead}</p>}
      {link && <div className="mt-4">{link}</div>}
    </Rise>
  );
}
const More = ({ to, children }: { to: string; children: ReactNode }) =>
  <Link to={to} className="ts-sm group inline-flex items-center gap-1 text-grey-900">{children}<I.ArrowRight className="size-4 text-grey-400 transition-transform group-hover:translate-x-0.5" /></Link>;

/** White card on the grey-25 stage, the same r16 Grey/100 card the app uses for stat blocks. */
export const Card = ({ className, children }: { className?: string; children: ReactNode }) =>
  <div className={cn("rounded-[16px] border border-grey-100 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]", className)}>{children}</div>;
export const CardHead = ({ icon, children, right }: { icon: ReactNode; children: ReactNode; right?: ReactNode }) =>
  <div className="ts-sm flex items-center gap-2 px-3 pt-3 text-grey-900 [&_svg]:size-4 [&_svg]:text-grey-400">{icon}<span className="flex-1">{children}</span>{right}</div>;

// ---------- Nav

export function LandingNav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const link = "ts-sm rounded-[8px] px-2.5 py-1.5 text-grey-500 transition-colors hover:text-grey-900";
  return (
    <header className={cn("sticky top-0 z-40 transition-[background-color,border-color] duration-200", scrolled ? "border-b border-grey-50 bg-white/85 backdrop-blur" : "border-b border-transparent")}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-6 px-5 sm:px-8">
        <Link to="/" aria-label="Iris home"><Wordmark /></Link>
        <nav aria-label="Main" className="flex items-center gap-0.5 max-md:hidden">
          <a href="/#how" className={link}>How it works</a>
          <Link to="/pricing" className={link}>Pricing</Link>
          <a href="/#faq" className={link}>Questions</a>
          <Link to="/demo" className={link}>Demo</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link to="/login" className={link}>Log in</Link>
          <Link to="/signup" className={cn(DARK, "h-8 px-3")}>Start free</Link>
        </div>
      </div>
    </header>
  );
}

function Announcement() {
  return (
    <a href="/#how" className="ts-xs group flex h-9 items-center justify-center gap-1.5 bg-purple-50 text-purple-600">
      <I.Sparkles className="size-3.5 text-purple-400" />
      New: Iris now reads your replies and updates your tracker
      <I.ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
    </a>
  );
}

// ---------- Hero: soft purple light behind a left-aligned headline

export function Light() {
  const reduce = useReducedMotion();
  const beams = [
    { left: "52%", w: 90, c: "var(--color-purple-200)", o: 0.7, d: 0 },
    { left: "62%", w: 160, c: "var(--color-purple-300)", o: 0.45, d: 1.2 },
    { left: "74%", w: 70, c: "var(--color-purple-100)", o: 0.9, d: 0.6 },
    { left: "83%", w: 120, c: "var(--color-purple-400)", o: 0.25, d: 1.8 },
  ];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[760px] overflow-hidden [mask-image:linear-gradient(to_bottom,black_40%,transparent)]">
      {beams.map((b, i) => (
        <motion.span key={i} className="absolute -top-40 h-[900px] rounded-full blur-[48px]"
          style={{ left: b.left, width: b.w, background: `linear-gradient(to bottom, transparent, ${b.c} 35%, transparent 85%)`, rotate: 28 }}
          initial={{ opacity: 0 }} animate={reduce ? { opacity: b.o } : { opacity: [b.o * 0.7, b.o, b.o * 0.7] }}
          transition={reduce ? { duration: 0.6 } : { duration: 7, repeat: Infinity, ease: "easeInOut", delay: b.d }} />
      ))}
    </div>
  );
}

function Hero() {
  return (
    <section className="relative">
      <Light />
      <div className="relative mx-auto max-w-[1200px] px-5 pt-24 sm:px-8 max-sm:pt-14">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="max-w-[760px]">
          <Pill tone="purple" icon={<I.Autopilot />}>Autopilot for job applications</Pill>
          <h1 className="mt-5 text-balance font-[family-name:var(--font-title)] text-[56px] font-semibold leading-[60px] tracking-[-0.04em] text-grey-900 max-sm:text-[38px] max-sm:leading-[42px]">
            Apply to more jobs. Spend less of your life doing it.
          </h1>
          <p className="ts-md mt-4 max-w-[520px] text-pretty font-normal tracking-[-0.01em] text-grey-500">
            Tell Iris what you're looking for once. It finds matches every morning, applies to the ones you approve, and reads every reply.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-2">
            <Link to="/signup" className={DARK}>Start free<I.ArrowRight /></Link>
            <Link to="/demo" className={OUTLINE}>Try the demo</Link>
          </div>
          <p className="ts-xs mt-3 text-grey-400">10 applications a month free. No card needed.</p>
        </motion.div>
      </div>
    </section>
  );
}

// ---------- The product shot: Matches with a match open, built from the app's own pieces

const MATCHES = [
  { title: "Product Designer", company: "Tessera", where: "Remote (Europe)", pay: "€95k – €120k", fit: 94 },
  { title: "Senior Product Designer", company: "Northwind", where: "London, UK", pay: "£80k – £95k", fit: 89 },
  { title: "UX Designer, Payments", company: "Quarry", where: "Remote", pay: "Not listed", fit: 83 },
  { title: "Design Engineer", company: "Lumen Labs", where: "Berlin, DE", pay: "€85k – €100k", fit: 76 },
  { title: "Brand & Product Designer", company: "Oriel", where: "New York, US", pay: "$150k – $180k", fit: 72 },
];
const fitTone = (f: number) => (f >= 85 ? "text-green-600" : f >= 75 ? "text-grey-900" : "text-orange-600");

function RailIcons() {
  const items = [<I.ProcessActive />, <I.MatchesActive />, <I.Suitcase />, <I.Inbox />, <I.CalendarMonth />];
  return (
    <div className="flex w-[59px] shrink-0 flex-col items-center gap-4 border-r border-grey-100 bg-grey-25 py-3 max-md:hidden">
      <span className="grid size-8 place-items-center"><IrisMark className="size-5" /></span>
      <div className="grid gap-0.5">{items.map((ic, i) => <span key={i} className={cn("grid size-8 place-items-center rounded-[8px] [&_svg]:size-4", i === 1 ? "bg-grey-50 text-grey-900" : "text-grey-400")}>{ic}</span>)}</div>
      <div className="h-px w-8 bg-grey-100" />
      <div className="grid gap-0.5">{[<I.Autopilot />, <I.Document3 />, <I.FindJobs />].map((ic, i) => <span key={i} className="grid size-8 place-items-center text-grey-400 [&_svg]:size-4">{ic}</span>)}</div>
    </div>
  );
}

/** Runs `step` every `ms` while `on`. */
export function useLoop(step: () => void, ms: number, on: boolean) {
  const ref = useRef(step);
  ref.current = step;
  useEffect(() => { if (!on) return; const t = setInterval(() => ref.current(), ms); return () => clearInterval(t); }, [ms, on]);
}

/** The arrow cursor used in the product demos. */
function Cursor({ x, y, down }: { x: number; y: number; down: boolean }) {
  return (
    <motion.svg aria-hidden width="22" height="22" viewBox="0 0 24 24" className="pointer-events-none absolute left-0 top-0 z-20 drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]"
      initial={false} animate={{ x, y, scale: down ? 0.85 : 1 }} transition={{ x: { type: "spring", stiffness: 140, damping: 22 }, y: { type: "spring", stiffness: 140, damping: 22 }, scale: { duration: 0.12 } }}>
      <path d="M4 2.5 20 11l-7.2 1.9L9.4 20 4 2.5Z" fill="#111" stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
    </motion.svg>
  );
}

const REPLIES = [
  { company: "Halcyon", subject: "Interview: Product Designer, Growth", kind: "interview" as const, note: "Added to Schedule" },
  { company: "Kestrel", subject: "Your offer from Kestrel", kind: "offer" as const, note: "Moved to Offers" },
  { company: "Quarry", subject: "Quick question about your application", kind: "reply" as const, note: "Needs you" },
];

/**
 * Matches, playing itself while it's on screen: the cursor picks the top match, presses Apply, the row
 * leaves, the tab counts morph, and every so often a reply lands. Any hover or click hands it to you.
 */
function ProductShot() {
  const frame = useRef<HTMLDivElement>(null);
  const apply = useRef<HTMLSpanElement>(null);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const inView = useInView(frame, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [yours, setYours] = useState(false);
  const [left, setLeft] = useState(MATCHES.map((_, i) => i));
  const [sel, setSel] = useState(0);
  const [applied, setApplied] = useState(12);
  const [cur, setCur] = useState({ x: 0, y: 0, down: false, show: false });
  const [reply, setReply] = useState(0);
  const playing = inView && !yours && !reduce;
  const m = MATCHES[sel];
  const tick = useRef(0);

  const at = (el: Element | null | undefined, dx = 0.5, dy = 0.5) => {
    const f = frame.current?.getBoundingClientRect(), r = el?.getBoundingClientRect();
    return f && r ? { x: r.left - f.left + r.width * dx, y: r.top - f.top + r.height * dy } : { x: 0, y: 0 };
  };

  // Three beats per approval: point at the row, move to Apply, click.
  useLoop(() => {
    const beat = tick.current++ % 3;
    if (!left.length) { setLeft(MATCHES.map((_, i) => i)); setSel(0); setApplied(12); return; }
    const first = left[0];
    if (beat === 0) { setSel(first); setCur({ ...at(rows.current[first], 0.35, 0.6), down: false, show: true }); }
    if (beat === 1) setCur({ ...at(apply.current, 0.4, 0.6), down: false, show: true });
    if (beat === 2) {
      setCur((c) => ({ ...c, down: true }));
      setTimeout(() => {
        setCur((c) => ({ ...c, down: false }));
        setLeft((l) => l.slice(1)); setApplied((n) => n + 1);
        if (left.length > 1) setSel(left[1]);
        if (first % 2 === 1) setReply((r) => r + 1);
      }, 160);
    }
  }, 1100, playing);
  useEffect(() => { if (!playing) setCur((c) => ({ ...c, show: false })); }, [playing]);

  const take = () => { if (!yours) { setYours(true); setLeft(MATCHES.map((_, i) => i)); setApplied(12); } };
  const r = REPLIES[reply % REPLIES.length];

  return (
    <Rise className="relative mx-auto mt-16 max-w-[1200px] px-5 sm:px-8">
      <div ref={frame} onPointerDown={take} className="relative rounded-[24px] bg-grey-50/70 p-2 ring-1 ring-grey-100 sm:p-3">
        <div className="flex h-[560px] overflow-hidden rounded-[16px] border border-grey-100 bg-white text-left shadow-[0_24px_60px_-30px_rgba(0,0,0,0.25)] max-sm:h-auto">
          <RailIcons />
          <div className="min-w-0 flex-1 overflow-hidden px-6 py-6 max-sm:px-4">
            <div className="ts-title text-grey-900">Matches</div>
            <div className="mt-5"><AutopilotStrip icon={<I.Autopilot />}>Autopilot checked 2 hours ago for <b className="font-medium text-purple-600">Product Designer, Senior Product Designer</b> in Remote, London</AutopilotStrip></div>
            <div className="mt-5 flex gap-1">
              {([["To review", left.length], ["Applied", applied], ["Skipped", 3]] as const).map(([l, n], i) => (
                <span key={l} className={cn("ts-sm flex h-8 items-center gap-1.5 rounded-[10px] px-2.5", i === 0 ? "bg-grey-50 text-grey-900" : "text-grey-500")}>{l}<span className="tabular-nums text-grey-400"><TextMorph>{String(n)}</TextMorph></span></span>
              ))}
            </div>
            <div className="mt-4">
              <TableHead className="grid grid-cols-[minmax(0,1fr)_150px_70px] max-lg:grid-cols-[minmax(0,1fr)_70px]"><span className="px-2">Role</span><span className="px-2 max-lg:hidden">Location</span><span className="px-2">Fit</span></TableHead>
              <AnimatePresence initial={false} mode="popLayout">
                {left.map((i) => { const row = MATCHES[i]; return (
                  <motion.button layout key={row.company} ref={(el) => { rows.current[i] = el; }} type="button" onClick={() => setSel(i)}
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 24, transition: { duration: 0.22 } }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className={cn("grid h-[60px] w-full grid-cols-[minmax(0,1fr)_150px_70px] items-center border-b border-grey-50 px-2 text-left transition-colors max-lg:grid-cols-[minmax(0,1fr)_70px]", sel === i ? "bg-grey-25" : "hover:bg-grey-25/60")}>
                    <span className="flex min-w-0 items-center gap-3 px-2"><Mono name={row.company} /><span className="min-w-0"><span className="ts-sm block truncate text-grey-900">{row.title}</span><span className="ts-sm block truncate text-grey-400">{row.company}</span></span></span>
                    <span className="ts-sm flex items-center gap-1.5 truncate px-2 text-grey-600 max-lg:hidden"><I.Location className="size-4 shrink-0 text-grey-400" />{row.where}</span>
                    <span className={cn("ts-sm px-2 tabular-nums", fitTone(row.fit))}>{row.fit}%</span>
                  </motion.button>
                ); })}
              </AnimatePresence>
              {!left.length && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="ts-sm flex h-[120px] flex-col items-center justify-center gap-1 text-grey-500">
                  <I.CheckFill className="size-5 text-green-600" />All caught up. Iris checks again tomorrow morning.
                </motion.div>
              )}
            </div>
          </div>
          <aside className="flex w-[360px] shrink-0 flex-col gap-5 border-l border-grey-100 p-5 max-lg:hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={sel} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col gap-5">
                <div className="flex items-center gap-3"><Mono name={m.company} /><div className="min-w-0"><div className="ts-md-bold truncate text-grey-900">{m.title}</div><div className="ts-sm text-grey-400">{m.company}</div></div></div>
                <div className="flex flex-col gap-2.5">
                  <Detail icon={<I.Confidence />} label="Fit"><span className={fitTone(m.fit)}>{m.fit}%</span></Detail>
                  <Detail icon={<I.Location />} label="Location"><span className="text-grey-800">{m.where}</span></Detail>
                  <Detail icon={<I.SemicircleDash />} label="Salary"><span className="text-grey-800">{m.pay}</span></Detail>
                </div>
                <PanelSection title="Why Iris picked it">
                  <ul className="flex flex-col gap-2">
                    {["Title matches “Product Designer”", "Inside your time zones", "Above your salary floor"].map((t) => <li key={t} className="ts-sm flex gap-2 text-grey-600"><I.CheckFill className="mt-0.5 size-4 shrink-0 text-green-600" />{t}</li>)}
                  </ul>
                </PanelSection>
              </motion.div>
            </AnimatePresence>
            <div className="mt-auto flex justify-between">
              <button type="button" className={cn(OUTLINE, "h-8")} onClick={() => { setLeft((l) => l.filter((x) => x !== sel)); }}>Skip</button>
              <motion.span ref={apply} animate={{ scale: cur.down ? 0.94 : 1 }} transition={{ duration: 0.12 }}>
                <button type="button" className={cn(DARK, "h-8")} onClick={() => { setLeft((l) => { const n = l.filter((x) => x !== sel); if (n.length) setSel(n[0]); return n; }); setApplied((n) => n + 1); }}>Apply</button>
              </motion.span>
            </div>
          </aside>
        </div>
        <AnimatePresence>{cur.show && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-lg:hidden"><Cursor x={cur.x} y={cur.y} down={cur.down} /></motion.div>}</AnimatePresence>
      </div>
      {/* A reply landing, the way the hoplite shot overlaps a phone. A new one slides in every other approval. */}
      <div className="absolute -bottom-8 right-2 w-[300px] max-md:hidden sm:right-0">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={reply} initial={{ opacity: 0, y: 16, scale: 0.98 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true }} exit={{ opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.2 } }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="rounded-[16px] border border-grey-100 bg-white p-3 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.18)]">
            <div className="flex items-center gap-2"><Mono name={r.company} size={20} /><span className="ts-sm flex-1 text-grey-900">{r.company}</span><span className="ts-xs text-grey-400">just now</span></div>
            <div className="ts-sm mt-2 text-grey-900">{r.subject}</div>
            <div className="mt-2 flex items-center justify-between"><Pill tone={MAIL[r.kind].tone} icon={MAIL[r.kind].icon}>{MAIL[r.kind].label}</Pill><span className="ts-xs text-grey-400">{r.note}</span></div>
          </motion.div>
        </AnimatePresence>
      </div>
    </Rise>
  );
}

// ---------- How it works: what you give Iris → what it does → what you get back

const RUN: { title: string; company: string; state: "applied" | "processing" | "blocked" | "queued" }[] = [
  { title: "Product Designer", company: "Tessera", state: "applied" },
  { title: "Senior Product Designer", company: "Northwind", state: "applied" },
  { title: "UX Designer, Payments", company: "Quarry", state: "processing" },
  { title: "Design Engineer", company: "Lumen Labs", state: "blocked" },
  { title: "Brand & Product Designer", company: "Oriel", state: "queued" },
];
const Tag = ({ children }: { children: ReactNode }) => <span className="ts-xs inline-flex h-6 items-center rounded-[8px] border border-grey-100 bg-white px-2 text-grey-700">{children}</span>;

/** Where each row is after `k` beats: done rows applied (Lumen Labs needs you), the next one applying, the rest queued. */
const runState = (i: number, k: number): (typeof RUN)[number]["state"] => (i < k ? (RUN[i].state === "blocked" ? "blocked" : "applied") : i === k ? "processing" : "queued");

function How() {
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { amount: 0.35 });
  const reduce = useReducedMotion();
  const [k, setK] = useState(2);
  const [mail, setMail] = useState(0);
  useLoop(() => { setK((x) => (x >= RUN.length + 1 ? 0 : x + 1)); if (k % 2 === 0) setMail((x) => x + 1); }, 1600, inView && !reduce);
  const done = Math.min(k, RUN.length);
  // newest on top: each beat one reply slides in and the oldest drops off
  const inboxRows = [mail + 2, mail + 1, mail].map((n) => ({ n, ...REPLIES[n % REPLIES.length] }));
  return (
    <section id="how" className="mx-auto max-w-[1200px] scroll-mt-20 px-5 pt-36 sm:px-8">
      <Head title="Applications done while you're doing something else."
        lead="Set your search once. Every morning Iris finds roles that fit, applies to the ones you approve, and keeps a receipt for each."
        link={<More to="/demo">See it with sample data</More>} />
      <Rise>
        <div ref={box} className="relative grid items-center gap-6 overflow-hidden rounded-[24px] bg-grey-25 p-6 ring-1 ring-grey-50 lg:grid-cols-[1fr_1.15fr_1fr] lg:gap-10 lg:p-10">
          {/* dashed connectors */}
          <svg aria-hidden className="pointer-events-none absolute inset-0 size-full text-grey-300 max-lg:hidden" preserveAspectRatio="none" viewBox="0 0 100 100">
            {/* the dashes drift left to right, so the diagram reads as things flowing through Iris */}
            {[...[22, 50, 78].map((y) => `M30.8 ${y} C 33 ${y}, 32.5 50, 34.8 50`), ...[30, 70].map((y) => `M66.2 50 C 68 50, 67.5 ${y}, 69.8 ${y}`)].map((d) => (
              <motion.path key={d} d={d} fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 4" vectorEffect="non-scaling-stroke"
                animate={inView && !reduce ? { strokeDashoffset: [0, -14] } : undefined} transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }} />
            ))}
          </svg>

          <div className="relative flex flex-col gap-3">
            <Card><CardHead icon={<I.Document3 />}>Your resume</CardHead><div className="flex flex-wrap gap-1.5 p-3"><Tag>Ada Okafor, Product Designer.pdf</Tag></div></Card>
            <Card><CardHead icon={<I.Autopilot />}>What you're looking for</CardHead><div className="flex flex-wrap gap-1.5 p-3">{["Product Designer", "Remote", "London", "€80k+", "Not agencies"].map((t) => <Tag key={t}>{t}</Tag>)}</div></Card>
            <Card><CardHead icon={<I.Book />} right={<span className="ts-xs text-grey-400">24 saved</span>}>Answer bank</CardHead><div className="ts-sm p-3 text-grey-500">"Do you need visa sponsorship?" <span className="text-grey-900">No</span></div></Card>
          </div>

          <Card className="relative">
            <CardHead icon={<I.Sparkles className="!text-purple-400" />} right={<span className="ts-xs tabular-nums text-grey-400"><TextMorph>{`${done} of ${RUN.length}`}</TextMorph></span>}>Applying to this morning's matches</CardHead>
            <div className="mx-3 mt-3 h-1.5 overflow-hidden rounded-full bg-grey-50"><motion.div className="h-full rounded-full bg-purple-400" initial={{ width: "0%" }} animate={{ width: `${(done / RUN.length) * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} /></div>
            <ul className="mt-2 px-1.5 pb-1.5">
              {RUN.map((r, i) => {
                const st = runState(i, k), s = APP_STATUS[st];
                return (
                  <li key={r.company} className={cn("flex h-11 items-center gap-2.5 rounded-[10px] px-1.5 transition-colors duration-300", st === "processing" && "bg-grey-25")}>
                    <Mono name={r.company} size={24} />
                    <span className="min-w-0 flex-1"><span className="ts-sm block truncate text-grey-900">{r.title}</span></span>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span key={st} initial={{ opacity: 0, scale: 0.9, y: 4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: -4 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
                        <Pill tone={s.tone} icon={s.icon}>{s.label}</Pill>
                      </motion.span>
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          </Card>

          <div className="relative flex flex-col gap-3">
            <Card>
              <CardHead icon={<I.Document2 />} right={<span className="ts-xs text-grey-400">Tessera</span>}>A receipt for every application</CardHead>
              <div className="flex flex-col gap-2 p-3">
                {[["Resume", "Product Designer.pdf"], ["Cover letter", "Written for this role"], ["Answers", "12 questions"]].map(([k, v]) => (
                  <div key={k} className="ts-sm flex justify-between gap-3"><span className="text-grey-500">{k}</span><span className="truncate text-grey-900">{v}</span></div>
                ))}
              </div>
            </Card>
            <Card>
              <CardHead icon={<I.Inbox />}>Replies, sorted</CardHead>
              <ul className="flex flex-col gap-2 p-3">
                <AnimatePresence initial={false} mode="popLayout">
                  {inboxRows.map((r) => (
                    <motion.li layout key={r.n} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="flex items-center gap-2"><Mono name={r.company} size={20} /><span className="ts-sm flex-1 text-grey-900">{r.company}</span><Pill tone={MAIL[r.kind].tone} icon={MAIL[r.kind].icon}>{MAIL[r.kind].label}</Pill></motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </Card>
          </div>
        </div>
      </Rise>
    </section>
  );
}

// ---------- Three cards, each with a slice of the real UI

function Slice({ children }: { children: ReactNode }) {
  return <div className="flex h-[220px] flex-col justify-end overflow-hidden rounded-[16px] bg-grey-25 px-4 pt-6 ring-1 ring-grey-50 [mask-image:linear-gradient(to_bottom,black_80%,transparent)]">{children}</div>;
}
function Feature({ slice, title, body, delay }: { slice: ReactNode; title: string; body: string; delay: number }) {
  return (
    <Rise delay={delay}>
      <Slice>{slice}</Slice>
      <h3 className="ts-md-bold mt-5 text-grey-900">{title}</h3>
      <p className="ts-sm mt-1 font-normal text-grey-500">{body}</p>
    </Rise>
  );
}

/** Rows get approved one after another: the button presses, morphs to "Applied", then the next one lights up. */
function ApproveSlice() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.5 });
  const reduce = useReducedMotion();
  const on = seen && !reduce;
  const [k, setK] = useState(0);
  useLoop(() => setK((x) => (x >= 4 ? 0 : x + 1)), 1300, on);
  return (
    <div ref={ref}><Card className="-mb-px rounded-b-none p-3">
      {MATCHES.slice(0, 3).map((r, i) => {
        const done = i < k, next = i === k;
        return (
          <div key={r.company} className={cn("flex items-center gap-2.5 py-2", i < 2 && "border-b border-grey-50")}>
            <Mono name={r.company} size={24} /><span className="ts-sm min-w-0 flex-1 truncate text-grey-900">{r.title}</span>
            <span className={cn("ts-sm tabular-nums", fitTone(r.fit))}>{r.fit}%</span>
            <motion.span layout className={cn(next ? DARK : OUTLINE, "h-7 min-w-[76px] px-2.5 transition-colors duration-300", done && "border-transparent bg-green-50 text-green-600 hover:bg-green-50")}>
              {done && <I.CheckFill className="!size-3.5 text-green-600" />}<TextMorph>{done ? "Applied" : "Apply"}</TextMorph>
            </motion.span>
          </div>
        );
      })}
    </Card></div>
  );
}

/** Each email starts as "Reading", then its label settles in, top to bottom. */
function RepliesSlice() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.5 });
  const reduce = useReducedMotion();
  const on = seen && !reduce;
  const [k, setK] = useState(3);
  useLoop(() => setK((x) => (x >= 4 ? 0 : x + 1)), 1100, on);
  const rows = [["Halcyon", "Interview next week?", "interview"], ["Kestrel", "Your offer from Kestrel", "offer"], ["Quarry", "Quick question about your application", "reply"]] as const;
  return (
    <div ref={ref}><Card className="-mb-px rounded-b-none p-3">
      {rows.map(([c, subj, kind], i) => (
        <div key={c} className={cn("flex items-center gap-2.5 py-2", i < 2 && "border-b border-grey-50")}>
          <Mono name={c} size={20} /><span className="ts-sm min-w-0 flex-1 truncate text-grey-900">{subj}</span>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={i < k ? kind : "reading"} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.2 }}>
              {i < k ? <Pill tone={MAIL[kind].tone} icon={MAIL[kind].icon}>{MAIL[kind].label}</Pill> : <Pill tone="grey" icon={<I.Loading className="animate-spin" />}>Reading</Pill>}
            </motion.span>
          </AnimatePresence>
        </div>
      ))}
    </Card></div>
  );
}

function Features() {
  return (
    <section className="mx-auto max-w-[1200px] px-5 pt-36 sm:px-8">
      <Head title="You make the calls. Iris does the typing." lead="Everything that needs a person comes to you, in one place. Everything else gets done." />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[repeat(3,minmax(0,1fr))] md:gap-6">
        <Feature delay={0} title="Approve in one tap" body="Each match shows a fit score and the reasons behind it. Approve, skip, or let Iris send the strong ones on its own."
          slice={<ApproveSlice />} />
        <Feature delay={0.06} title="Replies sort themselves" body="Connect your email and Iris reads invites, rejections and offers, then updates your tracker. It can't send or delete anything."
          slice={<RepliesSlice />} />
        <Feature delay={0.12} title="Walk in prepared" body="Interviews land on one schedule with the job, what you sent them, and the questions they're likely to ask."
          slice={<Card className="-mb-px rounded-b-none p-3">
            <div className="flex items-center gap-2.5"><Mono name="Halcyon" size={24} /><div className="min-w-0 flex-1"><div className="ts-sm truncate text-grey-900">Product Designer, Growth</div><div className="ts-xs text-grey-400">Halcyon · Google Meet</div></div></div>
            <div className="mt-3 flex flex-col gap-2">
              <Detail icon={<I.Clock />} label="When"><span className="text-grey-800">Tue, 2:00 pm</span></Detail>
              <Detail icon={<img src="/logos/google-meet.svg" alt="" className="size-4 object-contain" />} label="Where">
                <span className="ts-sm inline-flex h-6 items-center gap-0.5 rounded-[6px] border-[0.6px] border-sky-100 bg-sky-50 py-0.5 pl-1.5 pr-0.5 text-sky-600"><span className="underline decoration-sky-400 decoration-dotted decoration-[1.4px] underline-offset-[3px]">meet.google.com</span><I.ArrowRightUp className="size-4" /></span>
              </Detail>
              <Detail icon={<I.Bulb />} label="Prep"><span className="text-grey-800">6 likely questions</span></Detail>
            </div>
          </Card>} />
      </div>
    </section>
  );
}

// ---------- Trust: the one dark panel

const TRUST: [ReactNode, string, string][] = [
  [<I.Eye />, "Nothing goes out unseen", "Every application waits for your OK until you choose to hand more over."],
  [<I.Book />, "Asks once, never guesses", "A question it can't answer pauses that application. Your answer is saved and reused."],
  [<I.Shield />, "Volume with limits", "A daily cap, never the same role twice, and no more than two a month per company."],
  [<I.Lock />, "Read-only email", "Iris can't send, delete or move mail, and keeps only messages from companies you applied to."],
];
function Trust() {
  return (
    <section className="mx-auto max-w-[1200px] px-5 pt-36 sm:px-8">
      <Rise>
        <div className="relative overflow-hidden rounded-[24px] bg-grey-900 px-6 py-12 text-white sm:px-10 sm:py-14">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full bg-purple-400/25 blur-[90px]" />
          <div className="relative max-w-[560px]">
            <h2 className="font-[family-name:var(--font-title)] text-[36px] font-semibold leading-[42px] tracking-[-0.03em] max-sm:text-[28px] max-sm:leading-[34px]">Safe by default.</h2>
            <p className="ts-md mt-3 font-normal tracking-[-0.01em] text-white/60">Applying a lot only works if every application is one you'd have sent yourself.</p>
          </div>
          <div className="relative mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST.map(([icon, t, b]) => (
              <div key={t}>
                <span className="grid size-8 place-items-center rounded-[10px] bg-white/10 text-white/80 ring-1 ring-white/10 [&_svg]:size-4">{icon}</span>
                <h3 className="ts-sm-bold mt-4">{t}</h3>
                <p className="ts-sm mt-1 font-normal text-white/55">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </Rise>
    </section>
  );
}

// ---------- Pricing: the same plan cards as Settings → Plan and billing

export function PricingSection({ id, className }: { id?: string; className?: string }) {
  const [interval, setIv] = useState<Interval>("month");
  return (
    <section id={id} className={cn("mx-auto max-w-[1200px] scroll-mt-20 px-5 pt-36 sm:px-8", className)}>
      <Head title="Start free. Upgrade when it's working." lead="Only applications that actually get submitted count toward your limit. Cancel any time." />
      <Rise>
        <Tabs value={interval} onChange={setIv} tabs={[{ value: "month", label: "Monthly" }, { value: "year", label: "Yearly · 2 months free" }]} />
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[repeat(3,minmax(0,1fr))]">
          {PLANS.map((p) => {
            const monthly = interval === "year" ? Math.round(p.price.year / 12) : p.price.month;
            const pro = p.id === "pro";
            return (
              <div key={p.id} className={cn("flex flex-col gap-4 rounded-[16px] border p-5", pro ? "border-purple-300 bg-purple-50/40" : "border-grey-100 bg-white")}>
                <div className="flex items-center gap-2"><span className="ts-md-bold text-grey-900">{p.name}</span>{pro && <Pill tone="purple">Most picked</Pill>}</div>
                <div><span className="ts-title tabular-nums text-grey-900">${monthly}</span><span className="ts-sm text-grey-400"> / month</span></div>
                <p className="ts-sm text-grey-500">{p.blurb}</p>
                <ul className="flex flex-col gap-2">{p.features.map((f) => <li key={f} className="ts-sm flex gap-2 text-grey-600"><I.CheckFill className="mt-0.5 size-4 shrink-0 text-green-600" />{f}</li>)}</ul>
                <Link to="/signup" className={cn(pro ? DARK : OUTLINE, "mt-auto w-full")}>{p.id === "free" ? "Start free" : `Start with ${p.name}`}</Link>
              </div>
            );
          })}
        </div>
      </Rise>
    </section>
  );
}

// ---------- Questions

const FAQS: [string, string][] = [
  ["Will Iris apply to things I wouldn't?", "Not unless you let it. Every match waits for your approval by default. On Max you can let Iris send matches above a fit score you choose, and everything below still waits for you."],
  ["What happens when a form asks something new?", "Iris pauses that one application and asks you. Your answer goes into your answer bank and is reused, so you're never asked twice."],
  ["Does connecting my email let Iris send mail?", "No. Access is read-only, and Iris only keeps emails from companies you applied to. Disconnect any time and it deletes what it read."],
  ["What counts toward my monthly limit?", "Only applications Iris actually submits. Failed, cancelled or skipped ones don't count."],
  ["Can I cancel?", "Yes, from Settings at any time. You keep your plan until the end of the period, and your tracker stays on Free."],
];
export function Questions() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="mx-auto grid max-w-[1200px] scroll-mt-20 gap-10 px-5 pt-36 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
      <Head title="Questions" lead={<>The quickest answer is usually the <Link to="/demo" className="text-grey-900 underline decoration-grey-300 underline-offset-4 hover:decoration-grey-900">demo</Link>: it runs on sample data, no sign-up.</>} />
      <Rise>
        <ul className="border-t border-grey-100">
          {FAQS.map(([q, a], i) => (
            <li key={q} className="border-b border-grey-100">
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="ts-md flex w-full items-center justify-between gap-6 py-4 text-left text-grey-900">
                {q}<I.Add className={cn("size-5 shrink-0 text-grey-400 transition-transform duration-200", open === i && "rotate-45")} />
              </button>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                    <p className="ts-sm max-w-[560px] pb-5 font-normal text-grey-500">{a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          ))}
        </ul>
      </Rise>
    </section>
  );
}

// ---------- Closing call and footer

function Closing() {
  return (
    <section className="px-5 pt-40 text-center">
      <Rise>
        <h2 className="mx-auto max-w-[640px] text-balance font-[family-name:var(--font-title)] text-[44px] font-semibold leading-[50px] tracking-[-0.035em] text-grey-900 max-sm:text-[32px] max-sm:leading-[38px]">Less applying. More hearing back.</h2>
        <p className="ts-md mx-auto mt-3 max-w-[420px] font-normal tracking-[-0.01em] text-grey-500">Set your search once. Ten applications a month are free.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <Link to="/signup" className={DARK}>Start free<I.ArrowRight /></Link>
          <Link to="/demo" className={OUTLINE}>Try the demo</Link>
        </div>
      </Rise>
    </section>
  );
}

const COLS: [string, string, [string, string][]][] = [
  ["Product", "var(--color-purple-400)", [["How it works", "/#how"], ["Pricing", "/pricing"], ["Demo", "/demo"], ["Chrome extension", "https://chromewebstore.google.com"]]],
  ["Account", "var(--color-blue-500)", [["Start free", "/signup"], ["Log in", "/login"]]],
  ["Company", "var(--color-orange-500)", [["Feedback", "/feedback"], ["Privacy", "/privacy"], ["Terms", "/terms"]]],
];
export function LandingFooter() {
  return (
    <footer className="mt-40 overflow-hidden border-t border-grey-50 bg-grey-25">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 pt-14 sm:grid-cols-[1.4fr_repeat(3,1fr)] sm:px-8">
        <div>
          <Wordmark />
          <p className="ts-sm mt-3 max-w-[260px] font-normal text-grey-500">Automated job applications that only send what you'd send yourself.</p>
        </div>
        {COLS.map(([h, c, links]) => (
          <div key={h}>
            <div className="ts-xs text-grey-900">{h}</div>
            <div className="mt-1.5 h-0.5 w-4 rounded-full" style={{ background: c }} />
            <ul className="mt-4 flex flex-col gap-2">
              {links.map(([l, to]) => <li key={l}>{to.startsWith("http") ? <a href={to} target="_blank" rel="noreferrer" className="ts-sm text-grey-500 hover:text-grey-900">{l}</a> : <Link to={to} className="ts-sm text-grey-500 hover:text-grey-900">{l}</Link>}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-10 flex max-w-[1200px] items-center justify-between px-5 sm:px-8"><span className="ts-xs text-grey-400">© 2026 Iris</span></div>
      {/* The big faint wordmark the page ends on: Grey/50 letters with a pressed-in edge. */}
      <div aria-hidden className="mx-auto -mb-[0.22em] mt-6 max-w-[1200px] select-none px-5 sm:px-8">
        <div className="flex items-end gap-[0.06em] font-[family-name:var(--font-title)] text-[clamp(120px,26vw,360px)] font-bold leading-[0.8] tracking-[-0.05em] text-grey-50 [text-shadow:0_1px_0_white,0_-1px_0_rgba(0,0,0,0.06)]">
          <IrisMark className="mb-[0.06em] size-[0.72em] !text-grey-50 drop-shadow-[0_1px_0_white]" />iris
        </div>
      </div>
    </footer>
  );
}

// ---------- Pages

export default function Landing() {
  return (
    <div className="v2 min-h-svh overflow-x-clip bg-white">
      <Announcement />
      <LandingNav />
      <main>
        <Hero />
        <ProductShot />
        <How />
        <Features />
        <Trust />
        <PricingSection id="pricing" />
        <Questions />
        <Closing />
      </main>
      <LandingFooter />
    </div>
  );
}

export function LandingPricing() {
  return (
    <div className="v2 min-h-svh overflow-x-clip bg-white">
      <LandingNav />
      <main><PricingSection className="pt-16" /><Questions /><Closing /></main>
      <LandingFooter />
    </div>
  );
}

