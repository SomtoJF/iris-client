// The Suggested build's shell, from the Figma "Sidebar" component (Property 1=Expanded):
// 260 wide, Grey/25, 12px padding, 16px between groups, 32px nav rows, 16px icons, Inter sm.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useMe } from "@/lib/session";
import { useBilling } from "@/components/billing";
import { Segmented, useMenuKeys } from "@/ui";
import { Btn, cn, IconBtn, IrisMark } from "./ui";
import * as I from "./icons";
import { TooltipLayer } from "./tooltip";
import { ApplySheet } from "./apply";

type Item = { to: string; label: string; icon: ReactNode; active: ReactNode; external?: boolean };
const MAIN: Item[] = [
  { to: "/dashboard", label: "Overview", icon: <I.Process />, active: <I.ProcessActive /> },
  { to: "/matches", label: "Matches", icon: <I.Matches />, active: <I.MatchesActive /> },
  { to: "/applications", label: "Applications", icon: <I.Suitcase />, active: <I.SuitcaseActive /> },
  { to: "/inbox", label: "Inbox", icon: <I.Inbox />, active: <I.InboxActive /> },
  { to: "/schedule", label: "Schedule", icon: <I.CalendarMonth />, active: <I.CalendarMonthActive /> },
];
const TOOLS: Item[] = [
  { to: "/autopilot", label: "Autopilot", icon: <I.Autopilot />, active: <I.AutopilotActive /> },
  { to: "/answers", label: "Answer bank", icon: <I.Document3 />, active: <I.Document3Active /> },
  { to: "/job-search", label: "Find jobs", icon: <I.FindJobs />, active: <I.FindJobsActive /> },
  { to: "/analytics", label: "Analytics", icon: <I.ChartDecrease />, active: <I.ChartDecreaseActive /> },
];
const FOOT: Item[] = [
  { to: "/settings/application-profile", label: "Settings", icon: <I.Settings4 />, active: <I.Settings4Active /> },
  { to: "/feedback", label: "Feedback", icon: <I.ThumbUp2 />, active: <I.ThumbUp2Active /> },
];

/**
 * Fetch a page's data while the pointer is on its sidebar link, so the click lands on content rather than a
 * loading shimmer (Linear's "no loading screens"). Cached for 30s so passing over the sidebar doesn't refetch.
 */
const PRELOAD: Record<string, [unknown[], () => Promise<unknown>][]> = {
  "/dashboard": [[["jobs", "all"], () => api.jobs({ page: 1, limit: 500 })], [["matches"], api.matches], [["interviews"], api.interviews], [["autopilot"], api.autopilot]],
  "/matches": [[["matches"], api.matches], [["autopilot"], api.autopilot]],
  "/applications": [[["jobs", "all"], () => api.jobs({ page: 1, limit: 500 })]],
  "/inbox": [[["inbox"], api.inbox]],
  "/schedule": [[["interviews"], api.interviews]],
  "/autopilot": [[["autopilot"], api.autopilot]],
  "/answers": [[["answers"], api.answers]],
  "/analytics": [[["jobs", "all"], () => api.jobs({ page: 1, limit: 500 })]],
  "/job-search": [[["search-history"], api.searchHistory]],
  "/settings": [[["profile"], api.profile]],
};
function usePreload() {
  const qc = useQueryClient();
  return (to: string) => PRELOAD["/" + to.split("/")[1]]?.forEach(([queryKey, queryFn]) => qc.prefetchQuery({ queryKey, queryFn, staleTime: 30_000 }));
}

/**
 * Not in the Figma: what's waiting on each page. Urgent counts (things Iris is stuck on until you act: an
 * application that needs you, a question it can't answer, an email that needs a reply) get a red pill; plain
 * counts (matches to review, unread email) stay grey so the red keeps its meaning.
 */
type Attention = { n: number; urgent: boolean; tip: string };
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
function useAttention(): Record<string, Attention | undefined> {
  const opts = { staleTime: 30_000 };
  const matches = useQuery({ queryKey: ["matches"], queryFn: api.matches, ...opts });
  const jobs = useQuery({ queryKey: ["jobs", "all"], queryFn: () => api.jobs({ page: 1, limit: 500 }), ...opts });
  const inbox = useQuery({ queryKey: ["inbox"], queryFn: api.inbox, ...opts });
  const answers = useQuery({ queryKey: ["answers"], queryFn: api.answers, ...opts });
  const out: Record<string, Attention | undefined> = {};
  const review = matches.data?.filter((m) => m.status === "new").length ?? 0;
  if (review) out["/matches"] = { n: review, urgent: false, tip: plural(review, "match", "matches") + " to review" };
  const stuck = jobs.data?.data.filter((j) => j.status === "blocked").length ?? 0;
  if (stuck) out["/applications"] = { n: stuck, urgent: true, tip: `${plural(stuck, "application")} waiting on you` };
  const mail = inbox.data?.messages.filter((m) => !m.reviewed) ?? [];
  const reply = mail.filter((m) => m.needsReply).length;
  if (mail.length) out["/inbox"] = { n: reply || mail.length, urgent: !!reply, tip: reply ? `${plural(reply, "email")} to reply to` : `${plural(mail.length, "new email")}` };
  const missing = answers.data?.filter((a) => !a.answer).length ?? 0;
  if (missing) out["/answers"] = { n: missing, urgent: true, tip: `${plural(missing, "question")} Iris needs you to answer` };
  return out;
}
function Badge({ a }: { a: Attention }) {
  return (
    <span aria-hidden className={cn("ts-xs grid h-[18px] min-w-[18px] place-items-center rounded-full px-1.5 tabular-nums",
      a.urgent ? "bg-red-50 text-red-600" : "text-grey-400")}>{a.n > 99 ? "99+" : a.n}</span>
  );
}

function NavItem({ item, onNavigate, quiet, at, attn }: { item: Item; onNavigate?: () => void; quiet?: boolean; at?: string; attn?: Attention }) {
  const here = useLocation().pathname;
  const pathname = at ?? here;
  const section = "/" + item.to.split("/")[1];
  const on = pathname === item.to || (section !== "/dashboard" && pathname.startsWith(section));
  const preload = usePreload();
  return (
    <NavLink to={item.to} onClick={onNavigate} onPointerEnter={() => preload(item.to)} onFocus={() => preload(item.to)} aria-current={on ? "page" : undefined}
      className={cn("ts-sm flex h-8 items-center gap-2 rounded-[8px] px-2 transition-colors [&_svg]:size-4 [&_svg]:shrink-0",
        on ? "bg-grey-50 text-grey-900" : "text-grey-700 hover:bg-grey-50/60 hover:text-grey-900")}>
      <span className={on ? "text-grey-900" : quiet ? "text-grey-300" : "text-grey-400"}>{on ? item.active : item.icon}</span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {attn && <Badge a={attn} />}
      {attn && <span className="sr-only">, {attn.tip}</span>}
    </NavLink>
  );
}

/** "Tools ⌄": Geist xs-bold in the file, Inter xs here. Collapses its list. */
function Group({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="ts-xs flex items-center gap-0.5 self-start rounded px-1 text-grey-500 hover:text-grey-900">
        {label}<I.DownFill className={cn("size-3.5 text-grey-300 transition-transform duration-150", !open && "-rotate-90")} />
      </button>
      {open && <nav aria-label={label} className="grid gap-0.5">{children}</nav>}
    </div>
  );
}

const Avatar = ({ text, size }: { text: string; size: 18 | 32 }) => (
  <span aria-hidden className={cn("grid shrink-0 place-items-center bg-green-600 font-medium text-white", size === 18 ? "size-[18px] rounded-[5px] text-[12px]" : "size-8 rounded-[8px] text-[20px]")}>{text}</span>
);

/** The "Open account popover" frame. Opens upward from the account button. */
function Account({ compact }: { compact?: boolean }) {
  const { data: me } = useMe();
  const billing = useBilling();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  useMenuKeys(list, open, () => setOpen(false), opener);
  const name = me ? `${me.firstName} ${me.lastName}` : " ";
  const first = me?.firstName?.[0]?.toUpperCase() ?? "?";
  const plan = billing.data?.plan;
  // What the menu says under your name: how far through today's (or this month's) applications you are,
  // not your own email, which you already know. The switch pauses Autopilot without leaving the page.
  const pilot = useQuery({ queryKey: ["autopilot"], queryFn: api.autopilot });
  const p = pilot.data;
  const usage = billing.data?.usage;
  const progress = plan === "free"
    ? usage && `${usage.used} of ${usage.limit} free applications this month`
    : p && `${p.todayCount} of ${p.dailyLimit} applications today`;
  const ready = !!p?.targets.titles.length;
  const setPilot = useMutation({
    mutationFn: (enabled: boolean) => api.patchAutopilot({ enabled }),
    onMutate: (enabled) => { qc.setQueryData(["autopilot"], (d: typeof p) => d && { ...d, enabled }); },
    onSettled: () => qc.invalidateQueries({ queryKey: ["autopilot"] }),
    onSuccess: (_, enabled) => toast(enabled ? "Autopilot is on" : "Autopilot paused. Nothing new will be sent."),
  });
  const flip = () => {
    if (!p) return;
    if (!p.enabled && plan === "free") return go("/settings/billing");
    if (!p.enabled && !ready) return go("/autopilot?tab=preferences");
    setPilot.mutate(!p.enabled);
  };
  const go = (to: string) => { setOpen(false); nav(to); };
  async function logout() { await api.logout().catch(() => {}); qc.clear(); nav("/login"); }
  const row = "ts-sm flex h-8 w-full items-center gap-1.5 rounded-[10px] px-2 text-left outline-none transition-colors hover:bg-grey-25 focus-visible:bg-grey-50 [&_svg]:size-4";

  return (
    <div ref={box} className="relative">
      <AnimatePresence>
        {open && (
          <motion.div role="menu" ref={list} initial={{ opacity: 0, y: 6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4, transition: { duration: 0.1 } }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }} style={{ transformOrigin: "bottom left" }}
            className="absolute bottom-[calc(100%+8px)] left-0 z-50 flex w-[235px] flex-col gap-1 rounded-[16px] border border-grey-100 bg-white p-1 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-8px_rgba(0,0,0,0.14)]">
            <div className="flex items-center gap-3 px-2 py-1.5">
              <Avatar text={first} size={32} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="ts-sm truncate text-grey-900">{name}</span>
                  {plan && plan !== "free" && <span className="shrink-0 rounded-[4px] border-[0.6px] border-purple-100 bg-purple-50 px-1 py-0.5 text-[10px] font-bold uppercase leading-[14px] tracking-[0.02em] text-purple-700">{plan}</span>}
                </div>
                <div className="ts-xs h-4 truncate text-grey-400">{progress}</div>
              </div>
            </div>
            {p && <div className="h-px bg-grey-50" />}
            {p && (
              <button type="button" role="menuitemcheckbox" aria-checked={p.enabled} onClick={flip}
                className="flex w-full items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-left outline-none transition-colors hover:bg-grey-25 focus-visible:bg-grey-50">
                <span className="min-w-0 flex-1">
                  <span className="ts-sm block text-grey-900">Autopilot</span>
                  <span className="ts-xs block text-grey-400">{p.enabled ? "Searching and applying" : ready ? "Paused. Nothing new is sent" : "Not set up yet"}</span>
                </span>
                <span aria-hidden className={cn("relative h-[18px] w-8 shrink-0 rounded-full transition-colors duration-200", p.enabled ? "bg-purple-400" : "bg-grey-200")}>
                  <span className={cn("absolute left-[2px] top-[2px] size-[14px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.2)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]", p.enabled && "translate-x-[14px]")} />
                </span>
              </button>
            )}
            <div className="h-px bg-grey-50" />
            <div className="grid gap-px">
              {plan === "free"
                ? <button type="button" role="menuitem" onClick={() => go("/settings/billing")} className={cn(row, "text-purple-400")}><IrisMark className="size-4" />Subscribe to <b className="font-extrabold tracking-[0.02em]">PRO</b></button>
                : <button type="button" role="menuitem" onClick={() => go("/settings/billing")} className={cn(row, "text-grey-700")}><IrisMark className="size-4" />Plan and billing</button>}
              <button type="button" role="menuitem" onClick={() => go("/feedback/new")} className={cn(row, "text-grey-700")}><I.Information className="text-grey-300" />Need help?</button>
            </div>
            <div className="h-px bg-grey-50" />
            <button type="button" role="menuitem" onClick={() => { setOpen(false); logout(); }} className={cn(row, "text-red-600")}><I.Exit />Log out</button>
            <ReviewControls />
            <div className="ts-2xs px-2 py-1 text-grey-400">v1.5.69 · <Link to="/terms" className="underline decoration-grey-200 underline-offset-2 hover:text-grey-600">Terms &amp; Conditions</Link></div>
          </motion.div>
        )}
      </AnimatePresence>
      {compact
        ? <button ref={opener} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label={name} data-tip={name}
            className="grid size-[34px] place-items-center rounded-[8px] transition-colors hover:bg-grey-50"><Avatar text={first} size={18} /></button>
        : <button ref={opener} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu"
            className="ts-sm flex h-8 max-w-full items-center gap-2 rounded-[8px] px-2 text-grey-900 transition-colors hover:bg-grey-50">
            <Avatar text={first} size={18} /><span className="truncate">{name}</span><I.DownFill className="size-3.5 shrink-0 text-grey-400" />
          </button>}
    </div>
  );
}

/** Not in the Figma: the design-review switch (sample data) lives at the bottom of the account menu. */
function ReviewControls() {
  const qc = useQueryClient();
  const state = useQuery({ queryKey: ["lab-data"], queryFn: api.labData, select: (r) => r.data });
  const data = state.data === "empty" ? "empty" : "filled";
  async function setData(v: "filled" | "empty") {
    if (v === data) return;
    qc.setQueryData(["lab-data"], { data: v });
    await api.setLabData(v).catch(() => toast.error("Couldn't switch the data"));
    await qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "me" });
  }
  return (
    <div className="mx-1 mt-1 grid gap-1.5 rounded-[10px] border border-dashed border-grey-100 px-2 py-1.5" aria-label="Review controls">
      <div className="flex items-center justify-between gap-2"><span className="ts-xs text-grey-400">Data</span>
        <Segmented size="sm" value={data} onChange={setData} options={[{ value: "filled", label: "Filled" }, { value: "empty", label: "Empty" }]} /></div>
    </div>
  );
}

/** Figma "Sidebar", Property 1=Collapsed: 59 wide, Grey/25, 12px padding, a 32px column of 32×32 icon rows (r8,
 *  Grey/50 when active), groups split by a 1px Grey/100 rule instead of their headings, footer icons in Grey/300,
 *  and the 18px avatar in a 34px tile. The logo tile brings the full sidebar back. */
function RailItem({ item, quiet, attn }: { item: Item; quiet?: boolean; attn?: Attention }) {
  const { pathname } = useLocation();
  const preload = usePreload();
  const section = "/" + item.to.split("/")[1];
  const on = pathname === item.to || (section !== "/dashboard" && pathname.startsWith(section));
  return (
    <NavLink to={item.to} onPointerEnter={() => preload(item.to)} onFocus={() => preload(item.to)} aria-label={attn ? `${item.label}, ${attn.tip}` : item.label} data-tip={attn ? `${item.label} · ${attn.tip}` : item.label} data-tip-kbd={item.to === "/job-search" ? "⌘K" : undefined} aria-current={on ? "page" : undefined}
      className={cn("relative grid size-8 place-items-center rounded-[8px] transition-colors [&_svg]:size-4",
        on ? "bg-grey-50 text-grey-900" : cn("hover:bg-grey-50/60 hover:text-grey-900", quiet ? "text-grey-300" : "text-grey-400"))}>
      {on ? item.active : item.icon}
      {attn && <span aria-hidden className={cn("absolute right-1 top-1 size-1.5 rounded-full ring-2 ring-grey-25", attn.urgent ? "bg-red-500" : "bg-grey-400")} />}
    </NavLink>
  );
}

function Rail({ onExpand }: { onExpand: () => void }) {
  const attn = useAttention();
  const rule = <div className="h-px w-8 bg-grey-100" />;
  return (
    <div className="flex h-full flex-col items-start gap-4 p-3">
      <button type="button" onClick={onExpand} aria-label="Show sidebar" data-tip="Show sidebar"
        className="group/logo relative grid size-8 place-items-center rounded-[8px] transition-colors hover:bg-grey-50">
        <IrisMark className="size-5 transition-opacity group-hover/logo:opacity-0" />
        <I.SidebarClose className="absolute size-4 rotate-180 text-grey-500 opacity-0 transition-opacity group-hover/logo:opacity-100" />
      </button>
      <nav aria-label="App" className="grid gap-0.5">{MAIN.map((i) => <RailItem key={i.to} item={i} attn={attn[i.to]} />)}</nav>
      {rule}
      <nav aria-label="Tools" className="grid gap-0.5">{TOOLS.map((i) => <RailItem key={i.to} item={i} attn={attn[i.to]} />)}</nav>
      <div className="flex-1" />
      <nav aria-label="More" className="grid gap-0.5">
        {FOOT.map((i) => <RailItem key={i.to} item={i} quiet />)}
        <a href="https://chromewebstore.google.com" target="_blank" rel="noreferrer" aria-label="Get the Chrome Extension" data-tip="Get the Chrome Extension"
          className="grid size-8 place-items-center rounded-[8px] text-grey-300 transition-colors hover:bg-grey-50/60 hover:text-grey-900 [&_svg]:size-4"><I.Plugin2 /></a>
      </nav>
      <Account compact />
    </div>
  );
}

/** `at` pins the current page (the landing shows the sidebar as it looks on a given page). */
export function Sidebar({ onNavigate, onCollapse, at }: { onNavigate?: () => void; onCollapse?: () => void; at?: string }) {
  const attn = useAttention();
  const nav = useNavigate();
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-3">
      <div className="flex h-8 items-center justify-between gap-2">
        <Link to="/dashboard" onClick={onNavigate} className="flex h-8 items-center gap-1.5 rounded-[8px] px-2">
          <IrisMark className="size-5" />
          <span className="font-[family-name:var(--font-title)] text-[18px] font-bold leading-5 tracking-[-0.01em] text-grey-900">iris</span>
        </Link>
        <div className="flex items-center gap-2">
          <IconBtn label="Find jobs (⌘K)" onClick={() => { nav("/job-search"); onNavigate?.(); }}><I.Search /></IconBtn>
          {onCollapse && <IconBtn label="Hide sidebar" onClick={onCollapse}><I.SidebarClose /></IconBtn>}
        </div>
      </div>
      <nav aria-label="App" className="grid gap-0.5">{MAIN.map((i) => <NavItem key={i.to} item={i} onNavigate={onNavigate} at={at} attn={attn[i.to]} />)}</nav>
      <Group label="Tools">{TOOLS.map((i) => <NavItem key={i.to} item={i} onNavigate={onNavigate} at={at} attn={attn[i.to]} />)}</Group>
      <div className="min-h-4 flex-1" />
      <nav aria-label="More" className="grid gap-0.5">
        {FOOT.map((i) => <NavItem key={i.to} item={i} onNavigate={onNavigate} quiet at={at} />)}
        <a href="https://chromewebstore.google.com" target="_blank" rel="noreferrer"
          className="ts-sm flex h-8 items-center gap-2 rounded-[8px] px-2 text-grey-700 transition-colors hover:bg-grey-50/60 hover:text-grey-900 [&_svg]:size-4">
          <I.Plugin2 className="text-grey-300" /><span className="flex-1 truncate">Get the Chrome Extension</span><I.ArrowRightUp className="text-grey-400" />
        </a>
      </nav>
      <Account />
    </div>
  );
}

/** "+ Apply ⌄": paste a link, or go find one. Sits on every page header. */
/** "+ Apply": one button, no menu. It opens the paste-a-link sheet; Find jobs and Matches have their own nav items. */
export function ApplyButton() {
  const [sheet, setSheet] = useState(false);
  return (
    <>
      <Btn variant="dark" size="md" onClick={() => setSheet(true)}><I.Add />Apply</Btn>
      <ApplySheet open={sheet} onClose={() => setSheet(false)} />
    </>
  );
}

export default function Shell() {
  const [drawer, setDrawer] = useState(false);
  const [hidden, setHiddenState] = useState(() => localStorage.getItem("iris-v2-rail") === "1");
  const setHidden = (v: boolean) => { setHiddenState(v); localStorage.setItem("iris-v2-rail", v ? "1" : "0"); };
  const [moving, setMoving] = useState(false);
  const reduce = useReducedMotion();
  const { pathname } = useLocation();
  const nav = useNavigate();
  useEffect(() => setDrawer(false), [pathname]);
  // Toasts render outside the shell; this lets them pick up the Suggested build's corner smoothing (index.css).
  useEffect(() => { document.documentElement.classList.add("v2-app"); return () => document.documentElement.classList.remove("v2-app"); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); nav("/job-search"); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [nav]);

  return (
    <div className="v2 flex h-svh overflow-hidden">
      {/* Collapse / expand: the width moves on the drawer curve while the full sidebar keeps its 260px inside,
          so labels are clipped rather than squeezed; the leaving layout fades out fast, the arriving one fades in
          with a touch of blur once the width is mostly there. Clipping is on only while it moves, so the account
          menu can still spill out of the rail. */}
      <motion.aside initial={false} animate={{ width: hidden ? 59 : 260 }} transition={{ duration: reduce ? 0 : 0.28, ease: [0.32, 0.72, 0, 1] }}
        onAnimationStart={() => setMoving(true)} onAnimationComplete={() => setMoving(false)}
        className={cn("relative hidden shrink-0 border-r border-grey-100 bg-grey-25 lg:block", moving && "overflow-hidden")}>
        <AnimatePresence initial={false}>
          <motion.div key={hidden ? "rail" : "side"} className={cn("absolute inset-y-0 left-0", hidden ? "w-[59px]" : "w-[260px]")}
            initial={{ opacity: 0, filter: "blur(2px)" }} animate={{ opacity: 1, filter: "blur(0px)", transition: { duration: reduce ? 0 : 0.18, delay: reduce ? 0 : 0.08, ease: [0.23, 1, 0.32, 1] } }}
            exit={{ opacity: 0, filter: "blur(2px)", transition: { duration: reduce ? 0 : 0.1 } }}>
            {hidden ? <Rail onExpand={() => setHidden(false)} /> : <Sidebar onCollapse={() => setHidden(true)} />}
          </motion.div>
        </AnimatePresence>
      </motion.aside>
      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-black/10" onClick={() => setDrawer(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.aside className="absolute inset-y-0 left-0 w-[260px] border-r border-grey-100 bg-grey-25"
              initial={{ x: -24, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -16, opacity: 0, transition: { duration: 0.12 } }}
              transition={{ type: "spring", stiffness: 420, damping: 40 }}>
              <Sidebar onNavigate={() => setDrawer(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
      <main className="relative min-w-0 flex-1 overflow-y-auto">
        <div className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b border-grey-50 bg-white/90 px-3 backdrop-blur lg:hidden">
          <IconBtn label="Show sidebar" onClick={() => setDrawer(true)} className="rotate-180"><I.SidebarClose /></IconBtn>
          <IrisMark className="size-4" /><span className="font-[family-name:var(--font-title)] text-[15px] font-bold">iris</span>
        </div>
        <Outlet />
      </main>
      <TooltipLayer />
    </div>
  );
}
