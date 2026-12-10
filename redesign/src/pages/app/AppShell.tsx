import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen, BriefcaseBusiness, CalendarDays, ChartNoAxesColumn, CreditCard, Inbox, Mail, Rocket, ChevronDown, FileText, LayoutGrid, Link2, LogOut, MenuIcon, MessageSquare, Search, Settings, X,
} from "@/ui/icons";
import { useEffect, useState, type ReactNode } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { initials } from "@/lib/format";
import { useMe } from "@/lib/session";
import { getBuild, useBuild } from "@/lib/build";
const getSuggested = () => getBuild() === "suggested";
import { UsageMeter } from "@/components/billing";
import { Avatar, cn, IconButton, Kbd, Menu, MenuItem, MenuRule, Pill, Segmented } from "@/ui";

// Primary = the screens iris-client has today. Suggested = what a paid auto-apply product should have.
const NAV = {
  primary: {
    main: [
      { to: "/dashboard", label: "Overview", icon: <LayoutGrid /> },
      { to: "/job-search", label: "Job search", icon: <Search /> },
      { to: "/applications", label: "Applications", icon: <BriefcaseBusiness /> },
      { to: "/applications?tab=letters", label: "Cover letters", icon: <FileText /> },
      { to: "/analytics", label: "Analytics", icon: <ChartNoAxesColumn /> },
    ],
    tools: [] as { to: string; label: string; icon: ReactNode }[],
  },
  suggested: {
    main: [
      { to: "/dashboard", label: "Overview", icon: <LayoutGrid /> },
      { to: "/matches", label: "Matches", icon: <Inbox /> },
      { to: "/applications", label: "Applications", icon: <BriefcaseBusiness /> },
      { to: "/inbox", label: "Inbox", icon: <Mail /> },
      { to: "/interviews", label: "Interviews", icon: <CalendarDays /> },
    ],
    tools: [
      { to: "/autopilot", label: "Autopilot", icon: <Rocket /> },
      { to: "/answers", label: "Answer bank", icon: <BookOpen /> },
      { to: "/job-search", label: "Find jobs", icon: <Search /> },
      { to: "/analytics", label: "Analytics", icon: <ChartNoAxesColumn /> },
    ],
  },
};

// Saved views over the tracker, like the reference's coloured "Saved views".
const views = [
  { q: "status=blocked", label: "Needs you", color: "#d27a16" },
  { q: "status=processing", label: "Applying now", color: "#d9a319" },
  { q: "reply=interviewing", label: "Interviewing", color: "#3a6df0" },
  { q: "reply=offer", label: "Offers", color: "#2a9450" },
  { q: "reply=rejected", label: "Rejected", color: "#d8453c" },
];

const itemClass = (active: boolean) => cn(
  "relative flex h-8 items-center gap-2.5 rounded-lg px-2 text-[13.5px] font-medium transition-colors [&_svg]:size-[18px]",
  active ? "bg-ink/[0.06] text-ink" : "text-ink/70 hover:bg-ink/[0.04] hover:text-ink",
);

function useActive() {
  const { pathname, search } = useLocation();
  return (to: string) => {
    const [p, q] = to.split("?");
    const section = p.split("/")[1];
    if (p !== pathname && !((section === "settings" || section === "feedback") && pathname.startsWith(`/${section}`))) return false;
    const here = new URLSearchParams(search);
    if (q) return [...new URLSearchParams(q)].every(([k, v]) => here.get(k) === v);
    // Plain "/applications" is active only when no view or tab is applied.
    return !(p === "/applications" && (here.get("tab") || here.get("status") || here.get("reply")));
  };
}

// Design-review switch: swaps the mock between sample data and a brand-new account.
function DataToggle() {
  const qc = useQueryClient();
  const state = useQuery({ queryKey: ["lab-data"], queryFn: api.labData, select: (r) => r.data });
  const value = state.data === "empty" ? "empty" : "filled";
  async function set(v: "filled" | "empty") {
    if (v === value) return;
    qc.setQueryData(["lab-data"], { data: v });
    await api.setLabData(v).catch(() => toast.error("Couldn't switch the data"));
    await qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "me" });
  }
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[12.5px] text-ink/50">Data</span>
      <Segmented size="sm" value={value} onChange={set} options={[{ value: "filled", label: "Filled" }, { value: "empty", label: "Empty" }]} />
    </div>
  );
}

/** Switches between the straight redesign and the suggested product. Kept apart from the real nav so it reads as a review tool. */
export function BuildToggle(_: { className?: string }) {
  return null; // only one build ships here, so there is nothing to switch
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const nav = useNavigate();
  const isActive = useActive();
  // Applications waiting on the user, for the count beside "Needs you".
  const blocked = useQuery({ queryKey: ["jobs", "count", "blocked"], queryFn: () => api.jobs({ page: 1, limit: 1, status: "blocked" }), staleTime: 60_000 });
  const halted = useQuery({ queryKey: ["jobs", "count", "halted"], queryFn: () => api.jobs({ page: 1, limit: 1, status: "halted" }), staleTime: 60_000 });
  const waiting = (blocked.data?.total ?? 0) + (halted.data?.total ?? 0);
  const matches = useQuery({ queryKey: ["matches"], queryFn: api.matches, staleTime: 60_000, enabled: getSuggested() });
  const answers = useQuery({ queryKey: ["answers"], queryFn: api.answers, staleTime: 60_000, enabled: getSuggested() });
  const build = useBuild();
  const suggested = build === "suggested";
  const inbox = useQuery({ queryKey: ["inbox"], queryFn: api.inbox, staleTime: 60_000, enabled: suggested });
  const badges: Record<string, number> = suggested ? {
    "/matches": matches.data?.filter((m) => m.status === "new").length ?? 0,
    "/inbox": inbox.data?.messages.filter((m) => !m.reviewed || m.needsReply).length ?? 0,
    "/answers": answers.data?.filter((a) => !a.answer).length ?? 0,
  } : {};
  const { main, tools: more } = NAV[build];

  async function logout() { await api.logout().catch(() => {}); qc.clear(); nav("/login"); }
  const go = (to: string) => { nav(to); onNavigate?.(); };
  const first = initials(me?.firstName, me?.lastName).slice(0, 1);

  return (
    <div className="flex h-full flex-col px-3 pb-3 pt-3.5">
      <Link to="/dashboard" className="flex h-8 items-center gap-2.5 self-start rounded-lg pl-1.5 pr-2.5 hover:bg-ink/[0.04]">
        <span className="grid size-6 place-items-center rounded-md bg-ink"><img src="/mark.png" alt="" className="size-4" /></span>
        <span className="text-[14px] font-semibold tracking-[-0.01em]">Iris</span>
      </Link>

      <button type="button" onClick={() => go("/job-search")}
        className="mt-3 flex h-8 items-center gap-2 rounded-[10px] border border-line-2 bg-card px-2.5 text-left text-[13.5px] text-ink/40 shadow-[var(--shadow-xs)] transition-colors hover:text-ink/60 [&_svg]:size-4">
        <Search /><span className="flex-1">Search jobs</span><Kbd>⌘K</Kbd>
      </button>

      <nav aria-label="App" className="mt-4 grid gap-px">
        {main.map((n) => (
          <Link key={n.to} to={n.to} onClick={onNavigate} className={itemClass(isActive(n.to))} aria-current={isActive(n.to) ? "page" : undefined}>
            <span className="text-ink/55">{n.icon}</span>
            <span className="flex-1">{n.label}</span>
            {badges[n.to] ? <span className="min-w-5 rounded-md bg-iris-soft px-1.5 text-center text-[12px] font-medium tabular-nums text-iris-ink">{badges[n.to]}</span> : null}
          </Link>
        ))}
      </nav>

      {more.length > 0 && <>
      <div className="t-label mt-6 px-2">Tools</div>
      <nav aria-label="Tools" className="mt-1.5 grid gap-px">
        {more.map((n) => (
          <Link key={n.to} to={n.to} onClick={onNavigate} className={itemClass(isActive(n.to))} aria-current={isActive(n.to) ? "page" : undefined}>
            <span className="text-ink/55">{n.icon}</span>
            <span className="flex-1">{n.label}</span>
          </Link>
        ))}
      </nav>
      </>}

      {!suggested && <>
      <div className="t-label mt-6 px-2">Views</div>
      <nav aria-label="Views" className="mt-1.5 grid gap-px">
        {views.map((v) => {
          const to = `/applications?${v.q}`;
          return (
            <Link key={v.q} to={to} onClick={onNavigate} className={cn(itemClass(isActive(to)), "font-normal")} aria-current={isActive(to) ? "page" : undefined}>
              <span className="grid size-[18px] place-items-center"><span className="size-2 rounded-full" style={{ background: v.color }} /></span>
              <span className="flex-1">{v.label}</span>
              {v.q === "status=blocked" && waiting > 0 && <span className="text-[12px] tabular-nums text-ink/40">{waiting}</span>}
            </Link>
          );
        })}
      </nav>
      </>}

      <div className="min-h-6 flex-1" />
      <nav aria-label="More" className="grid gap-px">
        <Link to="/feedback" onClick={onNavigate} className={itemClass(isActive("/feedback"))}><span className="text-ink/55"><MessageSquare /></span>{suggested ? "Help & feedback" : "Feedback"}</Link>
        <Link to="/settings/application-profile" onClick={onNavigate} className={itemClass(isActive("/settings/application-profile"))}><span className="text-ink/55"><Settings /></span>Settings</Link>
      </nav>
      {suggested && <div className="mt-2"><UsageMeter compact /></div>}
      <div className="mt-2 grid gap-1.5 rounded-xl border border-dashed border-line-2 px-2.5 py-2" aria-label="Review controls">
        <BuildToggle />
        <DataToggle />
      </div>

      <div className="mt-2 border-t border-line pt-2">
        <Menu align="start" side="top" className="w-[260px]"
          trigger={({ toggle, open }) => (
            <button type="button" onClick={toggle} aria-expanded={open}
              className="flex h-9 max-w-full items-center gap-2 rounded-[10px] px-1.5 text-left transition-colors hover:bg-ink/[0.05]">
              <Avatar text={first} />
              <span className="truncate text-[13.5px] font-medium">{me ? `${me.firstName} ${me.lastName}` : " "}</span>
              <ChevronDown className="size-4 shrink-0 text-ink/40" />
            </button>
          )}>
          {(close) => (
            <>
              <div className="flex items-center gap-3 px-2.5 pb-2.5 pt-2">
                <Avatar text={first} className="size-10 rounded-[10px] text-[16px]" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[14px] font-medium">{me?.firstName} {me?.lastName}{me?.isAdmin && !suggested && <Pill tone="green" caps>Admin</Pill>}</div>
                  <div className="truncate text-[12.5px] text-ink/45">{me?.email}</div>
                </div>
              </div>
              <MenuRule />
              <MenuItem icon={<Settings />} onClick={() => { close(); go("/settings/account"); }}>Settings</MenuItem>
              {suggested && <MenuItem icon={<CreditCard />} onClick={() => { close(); go("/settings/billing"); }}>Plan and billing</MenuItem>}
              <MenuItem icon={<MessageSquare />} onClick={() => { close(); go("/feedback/new"); }}>Need help?</MenuItem>
              <MenuRule />
              <MenuItem icon={<LogOut />} danger onClick={() => { close(); logout(); }}>Log out</MenuItem>
            </>
          )}
        </Menu>
      </div>
    </div>
  );
}

const CRUMBS: Record<string, string> = {
  dashboard: "Overview", matches: "Matches", inbox: "Inbox", interviews: "Interviews", billing: "Plan and billing", autopilot: "Autopilot", answers: "Answer bank", "job-search": "Job search", applications: "Applications", analytics: "Analytics", feedback: "Feedback",
  settings: "Settings", "application-profile": "Profile", resumes: "Resumes", account: "Account", admin: "Usage", new: "New post",
};
function Breadcrumbs() {
  const { pathname, search } = useLocation();
  const parts = pathname.split("/").filter(Boolean);
  const q = new URLSearchParams(search);
  const crumbs: { label: string; to?: string }[] = parts.map((p, i) => ({
    label: CRUMBS[p] ?? (parts[0] === "feedback" ? "Post" : p),
    to: i < parts.length - 1 && !(parts[0] === "settings" && i === 0) ? "/" + parts.slice(0, i + 1).join("/") : undefined,
  }));
  if (parts[0] === "applications") {
    const view = views.find((v) => [...new URLSearchParams(v.q)].every(([k, val]) => q.get(k) === val));
    if (q.get("tab") === "letters") crumbs.push({ label: "Cover letters" });
    else if (view) crumbs.push({ label: view.label });
    if (crumbs.length > 1) crumbs[0].to = "/applications";
  }
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13.5px]">
      {crumbs.map((c, i) => (
        <span key={i} className="flex min-w-0 items-center gap-1.5">
          {i > 0 && <span className="text-ink/25">/</span>}
          {c.to ? <Link to={c.to} className="truncate text-ink/50 hover:text-ink">{c.label}</Link> : <span className="truncate text-ink/80">{c.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export default function AppShell() {
  const [open, setOpen] = useState(false);
  const { pathname, search } = useLocation();
  const nav = useNavigate();
  useEffect(() => setOpen(false), [pathname, search]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); nav("/job-search"); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [nav]);

  return (
    <div className="min-h-svh lg:p-3">
      <div className="flex min-h-svh bg-card lg:h-[calc(100svh-24px)] lg:min-h-0 lg:overflow-hidden lg:rounded-2xl lg:shadow-[var(--shadow-app)]">
        <aside className="hidden w-[248px] shrink-0 border-r border-line bg-side lg:block"><Sidebar /></aside>

        <AnimatePresence>
          {open && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <motion.div className="absolute inset-0 bg-black/10" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
              <motion.aside className="absolute inset-y-2 left-2 w-[264px] rounded-2xl bg-side shadow-[var(--shadow-float)]"
                initial={{ x: -24, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -16, opacity: 0, transition: { duration: 0.12 } }}
                transition={{ type: "spring", stiffness: 420, damping: 40 }}>
                <IconButton label="Close menu" onClick={() => setOpen(false)} className="absolute right-3 top-3.5"><X /></IconButton>
                <Sidebar onNavigate={() => setOpen(false)} />
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2 border-b border-line bg-card/90 px-3 backdrop-blur sm:px-5">
            <IconButton label="Open menu" onClick={() => setOpen(true)} className="lg:hidden"><MenuIcon /></IconButton>
            <Breadcrumbs />
            <div className="ml-auto flex items-center gap-1.5">
              <IconButton outline label="Copy link" onClick={() => navigator.clipboard?.writeText(location.href).then(() => toast("Link copied"), () => {})}><Link2 /></IconButton>
              <IconButton outline label="Need help?" onClick={() => nav("/feedback/new")}><MessageSquare /></IconButton>
            </div>
          </div>
          <main className="min-h-0 flex-1 lg:overflow-y-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

/** Page title row. */
export function PageHeader({ title, lead, actions }: { title: ReactNode; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 px-5 pb-5 pt-6 sm:px-8 sm:pt-7">
      <div className="min-w-0">
        <h1 className="t-page">{title}</h1>
        {lead && <p className="mt-1 text-[13.5px] text-ink/50">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
export const PageBody = ({ children, className }: { children: ReactNode; className?: string }) =>
  <div className={cn("px-5 pb-16 sm:px-8", className)}>{children}</div>;
