// The Suggested build's shell, from the Figma "Sidebar" component (Property 1=Expanded):
// 260 wide, Grey/25, 12px padding, 16px between groups, 32px nav rows, 16px icons, Inter sm.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useMe } from "@/lib/session";
import { useBilling } from "@/components/billing";
import { ApplyByLink } from "@/components/application";
import { Segmented } from "@/ui";
import { Btn, cn, IconBtn, IrisMark } from "./ui";
import * as I from "./icons";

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

function NavItem({ item, onNavigate, quiet, at }: { item: Item; onNavigate?: () => void; quiet?: boolean; at?: string }) {
  const here = useLocation().pathname;
  const pathname = at ?? here;
  const section = "/" + item.to.split("/")[1];
  const on = pathname === item.to || (section !== "/dashboard" && pathname.startsWith(section));
  return (
    <NavLink to={item.to} onClick={onNavigate} aria-current={on ? "page" : undefined}
      className={cn("ts-sm flex h-8 items-center gap-2 rounded-[8px] px-2 transition-colors [&_svg]:size-4 [&_svg]:shrink-0",
        on ? "bg-grey-50 text-grey-900" : "text-grey-700 hover:bg-grey-50/60 hover:text-grey-900")}>
      <span className={on ? "text-grey-900" : quiet ? "text-grey-300" : "text-grey-400"}>{on ? item.active : item.icon}</span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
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
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  const name = me ? `${me.firstName} ${me.lastName}` : " ";
  const first = me?.firstName?.[0]?.toUpperCase() ?? "?";
  const plan = billing.data?.plan;
  const go = (to: string) => { setOpen(false); nav(to); };
  async function logout() { await api.logout().catch(() => {}); qc.clear(); nav("/login"); }
  const row = "ts-sm flex h-8 w-full items-center gap-1.5 rounded-[10px] px-2 text-left transition-colors hover:bg-grey-25 [&_svg]:size-4";

  return (
    <div ref={box} className="relative">
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: 6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4, transition: { duration: 0.1 } }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }} style={{ transformOrigin: "bottom left" }}
            className="absolute bottom-[calc(100%+8px)] left-0 z-50 flex w-[235px] flex-col gap-1 rounded-[16px] border border-grey-100 bg-white p-1 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-8px_rgba(0,0,0,0.14)]">
            <div className="flex items-center gap-3 px-2 py-1.5">
              <Avatar text={first} size={32} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="ts-sm truncate text-grey-900">{name}</span>
                  {plan && plan !== "free" && <span className="shrink-0 rounded-[4px] border-[0.6px] border-purple-100 bg-purple-50 px-1 py-0.5 text-[10px] font-bold uppercase leading-[14px] tracking-[0.02em] text-purple-700">{plan}</span>}
                </div>
                <div className="ts-xs truncate text-grey-400">{me?.email}</div>
              </div>
            </div>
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
        ? <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label={name} title={name}
            className="grid size-[34px] place-items-center rounded-[8px] transition-colors hover:bg-grey-50"><Avatar text={first} size={18} /></button>
        : <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu"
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
function RailItem({ item, quiet }: { item: Item; quiet?: boolean }) {
  const { pathname } = useLocation();
  const section = "/" + item.to.split("/")[1];
  const on = pathname === item.to || (section !== "/dashboard" && pathname.startsWith(section));
  return (
    <NavLink to={item.to} aria-label={item.label} title={item.label} aria-current={on ? "page" : undefined}
      className={cn("grid size-8 place-items-center rounded-[8px] transition-colors [&_svg]:size-4",
        on ? "bg-grey-50 text-grey-900" : cn("hover:bg-grey-50/60 hover:text-grey-900", quiet ? "text-grey-300" : "text-grey-400"))}>
      {on ? item.active : item.icon}
    </NavLink>
  );
}

function Rail({ onExpand }: { onExpand: () => void }) {
  const rule = <div className="h-px w-8 bg-grey-100" />;
  return (
    <div className="flex h-full flex-col items-start gap-4 p-3">
      <button type="button" onClick={onExpand} aria-label="Show sidebar" title="Show sidebar"
        className="group/logo relative grid size-8 place-items-center rounded-[8px] transition-colors hover:bg-grey-50">
        <IrisMark className="size-5 transition-opacity group-hover/logo:opacity-0" />
        <I.SidebarClose className="absolute size-4 rotate-180 text-grey-500 opacity-0 transition-opacity group-hover/logo:opacity-100" />
      </button>
      <nav aria-label="App" className="grid gap-0.5">{MAIN.map((i) => <RailItem key={i.to} item={i} />)}</nav>
      {rule}
      <nav aria-label="Tools" className="grid gap-0.5">{TOOLS.map((i) => <RailItem key={i.to} item={i} />)}</nav>
      <div className="flex-1" />
      <nav aria-label="More" className="grid gap-0.5">
        {FOOT.map((i) => <RailItem key={i.to} item={i} quiet />)}
        <a href="https://chromewebstore.google.com" target="_blank" rel="noreferrer" aria-label="Get the Chrome Extension" title="Get the Chrome Extension"
          className="grid size-8 place-items-center rounded-[8px] text-grey-300 transition-colors hover:bg-grey-50/60 hover:text-grey-900 [&_svg]:size-4"><I.Plugin2 /></a>
      </nav>
      <Account compact />
    </div>
  );
}

/** `at` pins the current page (the landing shows the sidebar as it looks on a given page). */
export function Sidebar({ onNavigate, onCollapse, at }: { onNavigate?: () => void; onCollapse?: () => void; at?: string }) {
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
      <nav aria-label="App" className="grid gap-0.5">{MAIN.map((i) => <NavItem key={i.to} item={i} onNavigate={onNavigate} at={at} />)}</nav>
      <Group label="Tools">{TOOLS.map((i) => <NavItem key={i.to} item={i} onNavigate={onNavigate} at={at} />)}</Group>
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
      <ApplyByLink open={sheet} onClose={() => setSheet(false)} />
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
    </div>
  );
}
