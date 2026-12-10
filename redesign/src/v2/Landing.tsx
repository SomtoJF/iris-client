// The Suggested build's landing page, in the app's own design language (Figma Section 2 tokens, ts-* styles,
// r10 controls, Grey/100 hairlines, Purple/400 accent). There's no landing frame in Figma; the structure takes
// its cue from hoplite.sh: a quiet left-aligned hero, a large framed product shot, an inputs → work → results
// diagram, three cards with real UI in them, a dark trust panel, and a footer that ends on a big faint wordmark.
// Every piece of "product" on the page is built from the same components the app uses.
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { TextMorph } from "torph/react";
import { Link } from "react-router";
import { PLANS, type Interval } from "@/components/billing";
import { Rise } from "@/ui";
import type { Match, MailMessage } from "@/lib/api";
import { APP_STATUS, cn, Detail, interviewFormat, IrisMark, LinkPill, Logo, MAIL, Pill, Tabs } from "./ui";
import Matches, { Confidence } from "./Matches";
import Inbox from "./Inbox";
import Schedule from "./Schedule";
import Answers from "./Answers";
import { ANSWERS, demoClient, INCOMING, INTERVIEWS, MAILS, MATCHES, NEW_INTERVIEW, Screen, spot } from "./screens";
import * as I from "./icons";

// ---------- Small pieces

/** The company's logo. Sample companies are real ones (the demo account's), with logos shipped in /logos. */
export function Mono({ name, size = 32 }: { name: string; size?: 20 | 24 | 32 }) {
  return <Logo name={name} size={size} />;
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

// ---------- The product shot: the real Matches page, using itself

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
type Cur = { x: number; y: number; down: boolean; show: boolean };
const HIDDEN: Cur = { x: 0, y: 0, down: false, show: false };
const CursorLayer = ({ cur }: { cur: Cur }) => (
  <AnimatePresence>{cur.show && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><Cursor x={cur.x} y={cur.y} down={cur.down} /></motion.div>}</AnimatePresence>
);

/** The smallest element inside `root`'s page that shows `text`. */
function byText(root: HTMLElement | null, text: string, sel = "*") {
  const all = [...(root?.querySelectorAll(`main ${sel}`) ?? [])].filter((e) => e.textContent?.includes(text));
  return all.find((e) => ![...e.children].some((c) => c.textContent?.includes(text))) ?? null;
}

const REPLIES = [
  { company: "Stripe", subject: "Next step: chat with our design manager", kind: "interview" as const },
  { company: "Paystack", subject: "Your offer from Paystack", kind: "offer" as const },
  { company: "GitHub", subject: "Quick question about your application", kind: "reply" as const },
];

/**
 * The real Matches page with the demo account's matches. While it's on screen the cursor applies to the
 * best match, the row leaves To review and the Applied count goes up, exactly as it does in the app.
 */
function ProductShot() {
  const qc = useMemo(demoClient, []);
  const frame = useRef<HTMLDivElement>(null);
  const inView = useInView(frame, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [cur, setCur] = useState<Cur>(HIDDEN);
  const beat = useRef(0);
  useLoop(() => {
    const list = qc.getQueryData<Match[]>(["matches"]) ?? [];
    const next = list.filter((m) => m.status === "new").sort((a, b) => b.fit - a.fit)[0];
    if (!next || list.filter((m) => m.status === "approved").length >= 4) {
      setCur(HIDDEN); beat.current = 0; qc.setQueryData(["matches"], MATCHES()); return;
    }
    const row = byText(frame.current, next.title + next.companyName, '[role="button"]') ?? byText(frame.current, next.companyName)?.closest('[role="button"]');
    const btn = [...(row?.querySelectorAll("button") ?? [])].find((b) => b.textContent === "Apply");
    const b = beat.current++ % 3;
    if (b === 0) { const p = spot(frame.current, row, 0.28, 0.55); p && setCur({ ...p, down: false, show: true }); }
    if (b === 1) { const p = spot(frame.current, btn, 0.45, 0.6); p && setCur({ ...p, down: false, show: true }); }
    if (b === 2) {
      setCur((c) => ({ ...c, down: true }));
      setTimeout(() => { setCur((c) => ({ ...c, down: false })); qc.setQueryData<Match[]>(["matches"], (l) => l?.map((m) => m.id === next.id ? { ...m, status: "approved" } : m)); }, 160);
    }
  }, 1000, inView && !reduce);
  useEffect(() => { if (!inView) setCur(HIDDEN); }, [inView]);

  return (
    <Rise className="relative mx-auto mt-16 max-w-[1200px] px-5 sm:px-8">
      <div ref={frame} className="relative rounded-[24px] bg-grey-50/70 p-2 ring-1 ring-grey-100 sm:p-3">
        <div className="overflow-hidden rounded-[16px] border border-grey-100 bg-white shadow-[0_24px_60px_-30px_rgba(0,0,0,0.25)]">
          <Screen client={qc} at="/matches" page={<Matches />} />
        </div>
        <CursorLayer cur={cur} />
      </div>
    </Rise>
  );
}

// ---------- How it works: what you give Iris → what it does → what you get back

const RUN: { title: string; company: string; state: "applied" | "processing" | "blocked" | "queued" }[] = [
  { title: "Product Designer", company: "Raycast", state: "applied" },
  { title: "Product Designer, Payments", company: "Wise", state: "applied" },
  { title: "Senior UX Designer", company: "Moniepoint", state: "processing" },
  { title: "Product Designer", company: "Mercury", state: "blocked" },
  { title: "Brand & Product Designer", company: "Arc", state: "queued" },
];
const Tag = ({ children }: { children: ReactNode }) => <span className="ts-xs inline-flex h-6 items-center rounded-[8px] border border-grey-100 bg-white px-2 text-grey-700">{children}</span>;

/** Where each row is after `k` beats: done rows applied (Mercury needs you), the next one applying, the rest queued. */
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
            <Card><CardHead icon={<I.Autopilot />}>What you're looking for</CardHead><div className="flex flex-wrap gap-1.5 p-3">{["Product Designer", "Remote", "London, UK", "Lagos, Nigeria", "$90k+"].map((t) => <Tag key={t}>{t}</Tag>)}</div></Card>
            <Card><CardHead icon={<I.Book />} right={<span className="ts-xs text-grey-400">11 saved</span>}>Answer bank</CardHead><div className="ts-sm p-3 text-grey-500">"Do you require visa sponsorship?" <span className="text-grey-900">Yes for the UK and US</span></div></Card>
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
              <CardHead icon={<I.Document2 />} right={<span className="ts-xs text-grey-400">Raycast</span>}>A receipt for every application</CardHead>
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

// ---------- Built for real-world applying: four cards, each a real piece of the product (after sendr.ai)

const LOGOS = ["stripe.com.png", "linear.app.png", "figma.com.png", "notion.so.png", "gmail.svg", "monzo.com.png", "vercel.com.png", "spotify.com.png", "wise.com.png", "google-calendar.svg",
  "revolut.com.png", "airbnb.com.png", "duolingo.com.png", "github.com.png", "outlook.svg", "canva.com.png", "paystack.com.png", "flutterwave.com.png", "kuda.com.png", "google-meet.svg",
  "raycast.com.png", "mercury.com.png", "arc.net.png", "moniepoint.com.png", "zoom.svg", "andela.com.png", "chippercash.com.png", "microsoft-teams.svg", "chrome.svg"];

/** Rows of logo tiles drifting sideways, alternating direction. */
function LogoDrift() {
  const reduce = useReducedMotion();
  const rows = [0, 1, 2].map((r) => LOGOS.filter((_, i) => i % 3 === r));
  return (
    <div className="flex h-full flex-col justify-center gap-3 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
      {rows.map((row, r) => (
        <motion.div key={r} className="flex w-max gap-3" animate={reduce ? undefined : { x: r % 2 ? ["-50%", "0%"] : ["0%", "-50%"] }} transition={{ duration: 40 + r * 6, repeat: Infinity, ease: "linear" }}>
          {[...row, ...row].map((f, i) => (
            <span key={i} className="grid size-[60px] shrink-0 place-items-center rounded-[16px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06),0_0_0_1px_rgba(0,0,0,0.04)]">
              <img src={`/logos/${f}`} alt="" className="size-8 rounded-[8px] object-contain" draggable={false} />
            </span>
          ))}
        </motion.div>
      ))}
    </div>
  );
}

/** Autopilot as a sequence, like sendr's sequencer: each step lights up in turn. */
function AutopilotFlow() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.5 });
  const reduce = useReducedMotion();
  const [k, setK] = useState(0);
  useLoop(() => setK((x) => (x + 1) % 4), 1400, seen && !reduce);
  const steps: [ReactNode, string, ReactNode][] = [
    [<Logo name="Raycast" size={20} />, "New match found", <span className="ts-xs text-grey-500">Product Designer at Raycast</span>],
    [<I.Autopilot className="size-4 text-grey-500" />, "Fits your rules", <span className="w-[120px]"><Confidence fit={94} /></span>],
    [<I.Document3 className="size-4 text-grey-500" />, "Applies with your resume", <span className="ts-xs text-grey-500">Product Designer.pdf · cover letter</span>],
    [<I.Inbox className="size-4 text-grey-500" />, "Watches for the reply", <span className="ts-xs text-grey-500">Reads your inbox, read-only</span>],
  ];
  return (
    <div ref={ref} className="flex h-full flex-col items-center justify-center">
      {steps.map(([icon, t, sub], i) => (
        <div key={t} className="flex flex-col items-center">
          {i > 0 && <span className="h-4 border-l border-dashed border-grey-200" />}
          <div className={cn("flex w-[260px] flex-col items-center gap-1 rounded-[12px] border bg-white px-3 py-2 text-center transition-[border-color,box-shadow] duration-300",
            k === i ? "border-purple-300 shadow-[0_0_0_3px_var(--color-purple-50)]" : "border-grey-100")}>
            <span className="ts-sm flex items-center gap-1.5 text-grey-900">{icon}{t}</span>{sub}
          </div>
        </div>
      ))}
    </div>
  );
}

function EngineCard({ visual, title, body, to, className }: { visual: ReactNode; title: string; body: string; to: string; className?: string }) {
  return (
    // The whole card is the link, through the footer link's ::after, so the product inside can hold its own links.
    <div className={cn("group relative flex flex-col overflow-hidden rounded-[16px] border border-grey-100 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-[0_8px_24px_-12px_rgba(0,0,0,0.15)]", className)}>
      <div className="relative h-[340px] overflow-hidden bg-grey-25">{visual}</div>
      <div className="flex items-end justify-between gap-4 border-t border-grey-50 p-4">
        <div><Link to={`/demo?to=${to}`} className="ts-sm-bold text-grey-900 after:absolute after:inset-0">{title}</Link><div className="ts-xs mt-0.5 text-grey-500">{body}</div></div>
        <I.ArrowRightUp className="size-4 shrink-0 text-grey-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </div>
    </div>
  );
}

function Engine() {
  const qc = useMemo(demoClient, []);
  const iv = INTERVIEWS()[0];
  const f = interviewFormat(iv as never);
  return (
    <section className="mx-auto max-w-[1200px] px-5 pt-36 sm:px-8">
      <Rise className="mb-10 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
        <div>
          <div className="ts-xs uppercase tracking-[0.08em] text-purple-500">Built for real-world applying</div>
          <h2 className="mt-3 text-balance font-[family-name:var(--font-title)] text-[44px] font-semibold leading-[48px] tracking-[-0.035em] text-grey-900 max-sm:text-[30px] max-sm:leading-[36px]">The whole job search, in one place</h2>
        </div>
        <div>
          <p className="ts-md font-normal tracking-[-0.01em] text-grey-500">Everything you need to find roles, apply well and keep track, without a spreadsheet or twelve open tabs.</p>
          <div className="mt-4 flex gap-2"><Link to="/signup" className={cn(DARK, "h-8 px-3")}><I.ArrowRightUp />Start free</Link><Link to="/demo" className={cn(OUTLINE, "h-8 px-3")}><I.ArrowRightUp />Try the demo</Link></div>
        </div>
      </Rise>
      <div className="grid gap-4 md:grid-cols-2">
        <Rise><EngineCard to="/matches" title="Matches" body="Roles that fit, scored and explained, every morning."
          visual={<div className="absolute inset-x-0 top-0 [mask-image:linear-gradient(to_bottom,black_75%,transparent)]"><Screen client={qc} at="/matches" page={<Matches />} sidebar={false} size={{ w: 1180, h: 900 }} /></div>} /></Rise>
        <Rise delay={0.05}><EngineCard to="/applications" title="Applies wherever the job is" body="Company career pages and the boards they hire through." visual={<LogoDrift />} /></Rise>
        <Rise><EngineCard to="/autopilot" title="Autopilot" body="Hand over as much as you like, with limits you set." visual={<AutopilotFlow />} /></Rise>
        <Rise delay={0.05}><EngineCard to="/schedule" title="Interviews, prepped" body="The job, what you sent, and what they're likely to ask."
          visual={<div className="grid h-full place-items-center p-6">
            <div className="w-full max-w-[360px] rounded-[16px] border border-grey-100 bg-white p-4 shadow-[0_12px_32px_-16px_rgba(0,0,0,0.18)]">
              <div className="flex items-center gap-3"><Logo name={iv.companyName} url={iv.url} /><div className="min-w-0"><div className="ts-md-bold truncate text-grey-900">{iv.stage}</div><div className="ts-sm text-grey-400">{iv.companyName} · {iv.jobTitle}</div></div></div>
              <div className="mt-4 flex flex-col gap-2.5">
                <Detail icon={<I.Clock />} label="When"><span className="text-grey-800">{new Date(iv.startsAt).toLocaleString(undefined, { weekday: "short", hour: "numeric", minute: "2-digit" })} · {iv.durationMins} min</span></Detail>
                <Detail icon={f.icon} label="Where"><LinkPill href={`https://${iv.location}`}>{iv.location}</LinkPill></Detail>
                <Detail icon={<I.Person />} label="With"><span className="text-grey-800">{iv.interviewers[0].name}, {iv.interviewers[0].title}</span></Detail>
                <Detail icon={<I.Bulb />} label="Prep"><span className="text-grey-800">6 likely questions</span></Detail>
              </div>
            </div>
          </div>} /></Rise>
      </div>
    </section>
  );
}

// ---------- Watch it work: pick a part of the app on the left, see it being used on the right (weav's layout)

type Demo = { key: string; title: string; body: string; to: string; at: string; page: ReactNode; run: (qc: QueryClient, frame: HTMLElement | null, beat: number, move: (c: Cur) => void) => void; reset: (qc: QueryClient) => void };
const point = (frame: HTMLElement | null, el: Element | null | undefined, move: (c: Cur) => void, dx = 0.5, dy = 0.5, down = false) => { const p = spot(frame, el, dx, dy); if (p) move({ ...p, down, show: true }); };
type MailData = { connection: unknown; messages: MailMessage[] };

const DEMOS: Demo[] = [
  { key: "inbox", title: "Inbox", to: "/inbox", at: "/inbox", page: <Inbox />,
    body: "Connect Gmail or Outlook and Iris reads replies from the companies you applied to. Each one is labelled and your tracker updates itself. It can't send or delete.",
    reset: (qc) => qc.setQueryData<MailData>(["inbox"], (d) => d && { ...d, messages: MAILS() }),
    run: (qc, frame, b, move) => {
      const n = Math.floor(b / 3), step = b % 3, m = INCOMING[n % INCOMING.length];
      if (step === 0) {
        if (n > 0 && n % INCOMING.length === 0) qc.setQueryData<MailData>(["inbox"], (d) => d && { ...d, messages: MAILS() });
        qc.setQueryData<MailData>(["inbox"], (d) => d && { ...d, messages: [{ ...m, id: `${m.id}_${n}`, receivedAt: new Date().toISOString(), reviewed: false } as MailMessage, ...d.messages] });
      }
      if (step === 1) point(frame, byText(frame, m.subject)?.closest('[role="button"]'), move, 0.35, 0.5);
      if (step === 2) { point(frame, byText(frame, m.subject)?.closest('[role="button"]'), move, 0.35, 0.5, true); qc.setQueryData<MailData>(["inbox"], (d) => d && { ...d, messages: d.messages.map((x) => x.id === `${m.id}_${n}` && !x.needsReply ? { ...x, reviewed: true } : x) }); }
    } },
  { key: "schedule", title: "Schedule", to: "/schedule", at: "/schedule", page: <Schedule />,
    body: "When an email books an interview, it lands here with the meeting link, who you're meeting and what to prepare.",
    reset: (qc) => qc.setQueryData(["interviews"], INTERVIEWS()),
    run: (qc, frame, b, move) => {
      const step = b % 4;
      if (step === 0) qc.setQueryData(["interviews"], INTERVIEWS());
      if (step === 1) qc.setQueryData(["interviews"], [...INTERVIEWS(), NEW_INTERVIEW]);
      if (step >= 2) { const el = frame?.querySelector('main img[src*="wise"]')?.closest("button,[role=button],a,div"); point(frame, el, move, 0.5, 0.5, step === 3); }
    } },
  { key: "answers", title: "Answer bank", to: "/answers", at: "/answers", page: <Answers />,
    body: "When a form asks something new, Iris stops and asks you. Your answer is saved and reused on every form after that.",
    reset: (qc) => qc.setQueryData(["answers"], ANSWERS()),
    run: (qc, frame, b, move) => {
      const reply = "Yes. I designed the KYC and card flows at Kuda.";
      const input = frame?.querySelector<HTMLInputElement>('main input[aria-label^="Answer to Have you shipped"]');
      const save = input?.parentElement?.querySelector("button");
      // Type into the real input: set its value the way React expects, then fire input.
      const type = (t: string) => { if (!input) return; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, t); input.dispatchEvent(new Event("input", { bubbles: true })); };
      if (b === 0) qc.setQueryData(["answers"], ANSWERS());
      if (b === 1) point(frame, input, move, 0.2, 0.5);
      if (b === 2) { point(frame, input, move, 0.2, 0.5, true); type(reply.slice(0, 18)); }
      if (b === 3) { point(frame, input, move, 0.2, 0.5); type(reply.slice(0, 34)); }
      if (b === 4) type(reply);
      if (b === 5) point(frame, save, move, 0.5, 0.55);
      if (b === 6) { point(frame, save, move, 0.5, 0.55, true); setTimeout(() => qc.setQueryData<{ id: string }[]>(["answers"], (l) => l?.map((x) => x.id === "an_11" ? { ...x, answer: reply, source: "you", askedBy: undefined, usedCount: 1, lastUsedAt: new Date().toISOString() } : x)), 180); }
      if (b === 7) { const row = byText(frame, "regulated financial product")?.closest('[role="button"], tr, li, a') ?? byText(frame, "regulated financial product"); point(frame, row, move, 0.3, 0.5); }
    } },
];

function Live() {
  const [open, setOpen] = useState(0);
  const [hold, setHold] = useState(false);
  const qc = useMemo(demoClient, []);
  const frame = useRef<HTMLDivElement>(null);
  const inView = useInView(frame, { amount: 0.35 });
  const reduce = useReducedMotion();
  const [cur, setCur] = useState<Cur>(HIDDEN);
  const beat = useRef(0);
  const d = DEMOS[open];
  const BEATS = 9, MS = 1100;
  const go = (i: number) => { DEMOS.forEach((x) => x.reset(qc)); beat.current = 0; setCur(HIDDEN); setOpen(i); };
  useLoop(() => {
    const b = beat.current++;
    if (b >= BEATS && !hold) { go((open + 1) % DEMOS.length); return; }
    d.run(qc, frame.current, b, setCur);
  }, MS, inView && !reduce);
  return (
    <section className="mx-auto max-w-[1200px] px-5 pt-36 sm:px-8">
      <Head title="Watch it work." lead="This is the app, running on a sample account. Replies come in, interviews get booked, questions get answered." />
      <Rise className="grid overflow-hidden rounded-[24px] border border-grey-100 bg-white lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]" >
        <ul className="flex flex-col px-6 py-6 sm:px-10 sm:py-10" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
          {DEMOS.map((x, i) => (
            <li key={x.key} className={cn("border-b border-grey-100 last:border-0", i === open && "border-grey-900")}>
              <button type="button" aria-expanded={open === i} onClick={() => go(i)}
                className={cn("w-full py-5 text-left font-[family-name:var(--font-title)] text-[26px] font-medium leading-8 tracking-[-0.03em] transition-colors", open === i ? "text-grey-900" : "text-grey-300 hover:text-grey-600")}>{x.title}</button>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0, transition: { duration: 0.16 } }} transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }} className="overflow-hidden">
                    <p className="ts-md max-w-[420px] pb-5 font-normal tracking-[-0.01em] text-grey-500">{x.body}</p>
                    <Link to={`/demo?to=${x.to}`} className={cn(DARK, "mb-6")}>Open {x.title.toLowerCase()}<I.ArrowRight /></Link>
                    {!reduce && <div className="mb-[-1px] h-px bg-grey-100"><motion.div key={`${open}-${hold}`} className="h-px bg-grey-900" initial={{ width: "0%" }} animate={{ width: hold ? "0%" : "100%" }} transition={{ duration: hold ? 0 : (BEATS * MS) / 1000, ease: "linear" }} /></div>}
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          ))}
        </ul>
        <div className="relative bg-grey-25 p-6 sm:p-10 lg:p-12">
          <div ref={frame} className="relative">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={d.key} initial={{ opacity: 0, filter: "blur(2px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.25 }}
                className="overflow-hidden rounded-[14px] border border-grey-100 bg-white shadow-[0_24px_48px_-28px_rgba(0,0,0,0.3)]">
                <Screen client={qc} at={d.at} page={d.page} sidebar={false} size={{ w: 1080, h: 760 }} />
              </motion.div>
            </AnimatePresence>
            <CursorLayer cur={cur} />
          </div>
        </div>
      </Rise>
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

// ---------- Closing call: real company logos on an arc over the headline (after peec.ai)

const ARC: [string, string][] = [["Spotify", "spotify.com.png"], ["Airbnb", "airbnb.com.png"], ["Monzo", "monzo.com.png"], ["Figma", "figma.com.png"], ["Linear", "linear.app.png"], ["Stripe", "stripe.com.png"],
  ["Notion", "notion.so.png"], ["Vercel", "vercel.com.png"], ["Wise", "wise.com.png"], ["Revolut", "revolut.com.png"], ["Duolingo", "duolingo.com.png"], ["GitHub", "github.com.png"], ["Canva", "canva.com.png"]];

function Closing() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [lit, setLit] = useState(6);
  useLoop(() => setLit((x) => (x + (matchMedia("(max-width: 639px)").matches ? 2 - (x % 2) : 1)) % ARC.length), 1800, seen && !reduce);
  return (
    <section className="mx-auto max-w-[1200px] px-5 pt-36 sm:px-8">
      <div ref={ref} className="relative overflow-hidden rounded-[28px] bg-grey-25 px-5 pb-20 pt-[260px] text-center ring-1 ring-grey-50 max-sm:pt-[230px]">
        {ARC.map(([name, f], i) => {
          // a shallow arch: ends low and wide, the middle high
          const t = (i / (ARC.length - 1)) * 2 - 1, angle = t * 62;
          const x = Math.sin((angle * Math.PI) / 180) * 47, y = (1 - Math.cos((angle * Math.PI) / 180)) * 230;
          return (
            <motion.div key={name} className={cn("absolute top-[70px] flex flex-col items-center max-sm:top-[40px] max-sm:scale-75", i % 2 === 1 && "max-sm:hidden")} style={{ left: `calc(50% + ${x}%)`, translateX: "-50%", marginTop: y }}
              initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: Math.abs(t) * 0.25, ease: [0.23, 1, 0.32, 1] }}>
              <motion.span animate={{ y: lit === i ? -6 : 0, rotate: angle * 0.35 }} transition={{ type: "spring", stiffness: 300, damping: 24 }}
                className="grid size-[52px] place-items-center rounded-[14px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06),0_0_0_1px_rgba(0,0,0,0.04),0_8px_20px_-10px_rgba(0,0,0,0.2)]">
                <img src={`/logos/${f}`} alt="" className="size-7 rounded-[7px] object-contain" draggable={false} />
              </motion.span>
              <AnimatePresence>{lit === i && <motion.span initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} className="ts-sm absolute top-[60px] whitespace-nowrap text-grey-700">{name}</motion.span>}</AnimatePresence>
            </motion.div>
          );
        })}
        <Rise className="relative">
          <h2 className="mx-auto max-w-[640px] text-balance font-[family-name:var(--font-title)] text-[52px] font-semibold leading-[56px] tracking-[-0.035em] text-grey-900 max-sm:text-[34px] max-sm:leading-[40px]">Apply where you actually want to work</h2>
          <p className="ts-md mx-auto mt-4 max-w-[480px] font-normal tracking-[-0.01em] text-grey-500">Iris applies on company career pages and the boards they hire through, from Greenhouse and Lever to Ashby and Workday. Ten applications a month are free.</p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <Link to="/signup" className={DARK}>Start free<I.ArrowRight /></Link>
            <Link to="/demo" className="ts-sm group inline-flex items-center gap-1 text-grey-900">Try the demo<I.ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></Link>
          </div>
        </Rise>
      </div>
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
        <Engine />
        <Live />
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

