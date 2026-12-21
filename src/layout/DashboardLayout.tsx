import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import * as I from "@/components/redesign/icons";
import { IconBtn, IrisMark } from "@/components/redesign/ui";
import { cn } from "@/lib/utils";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useEndSession } from "@/hooks/end-session";
import { resetFerno } from "@/lib/ferno";
import { ApiError } from "@/services/api";
import { logout } from "@/services/auth";
import { useUserStore } from "@/zustand/userstore";

const CHROME_EXTENSION_URL = "https://chromewebstore.google.com/detail/iris/gkafmplebnbdnnbdafgfcnejfmaehhoj?utm_source=app";
const RAIL_KEY = "iris-v2-rail";
const WORKSPACE = [
  { to: "/dashboard", label: "Overview", icon: I.Process, active: I.ProcessActive },
  { to: "/matches", label: "Matches", icon: I.Matches, active: I.MatchesActive },
  { to: "/applications", label: "Applications", icon: I.Suitcase, active: I.SuitcaseActive },
  { to: "/analytics", label: "Analytics", icon: I.ChartDecrease, active: I.ChartDecreaseActive },
];
const TOOLS = [
  { to: "/autopilot", label: "Autopilot", icon: I.Autopilot, active: I.AutopilotActive },
  { to: "/job-search", label: "Find jobs", icon: I.FindJobs, active: I.FindJobsActive },
];
const ACCOUNT = [
  { to: "/settings/application-profile", label: "Settings", icon: I.Settings4, active: I.Settings4Active, section: "/settings" },
  { to: "/feedback", label: "Feedback", icon: I.ThumbUp2, active: I.ThumbUp2Active },
];
type NavigationItem = (typeof WORKSPACE | typeof TOOLS | typeof ACCOUNT)[number];

function Wordmark() {
  return (
    <>
      <IrisMark />
      <span className="font-title text-[18px] font-bold leading-5 tracking-[-0.01em] text-grey-900">iris</span>
    </>
  );
}

const navRow = "ts-sm flex h-8 items-center gap-2 rounded-[8px] px-2 transition-colors [&_svg]:size-4 [&_svg]:shrink-0";
const railRow = "grid size-8 place-items-center rounded-[8px] transition-colors [&_svg]:size-4";
const inactiveRow = "hover:bg-grey-50/60 hover:text-grey-900";
const accountRow = "ts-sm h-8 cursor-pointer rounded-[10px] px-2 text-grey-700 focus:bg-grey-25 focus:text-grey-700";

function NavItem({ item, compact, quiet, onNavigate }: { item: NavigationItem; compact?: boolean; quiet?: boolean; onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const section = "section" in item ? item.section : item.to;
  const current = pathname === section || pathname.startsWith(section + "/");
  const Icon = current ? item.active : item.icon;
  const iconColor = quiet ? "text-grey-300" : "text-grey-400";
  return (
    <NavLink to={item.to} onClick={onNavigate} title={compact ? item.label : undefined}
      aria-label={compact ? item.label : undefined} aria-current={current ? "page" : undefined}
      className={cn(compact ? railRow : navRow,
        current ? "bg-grey-50 text-grey-900" : cn(inactiveRow, compact ? iconColor : "text-grey-700"))}>
      {compact ? <Icon /> : (
        <>
          <span className={current ? "text-grey-900" : iconColor}><Icon /></span>
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
        </>
      )}
    </NavLink>
  );
}

function AccountAvatar({ initials, large }: { initials: string; large?: boolean }) {
  return <span aria-hidden className={cn("grid shrink-0 place-items-center bg-green-600 font-medium text-white", large ? "size-8 rounded-[8px] text-[20px]" : "size-[18px] rounded-[5px] text-[12px]")}>{initials}</span>;
}

function AccountMenu({ compact, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const user = useUserStore((state) => state.user);
  const endSession = useEndSession();
  const [signingOut, setSigningOut] = useState(false);
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  const initials = [user?.firstName, user?.lastName].map((part) => part?.charAt(0)).join("").toUpperCase();

  async function handleLogout() {
    setSigningOut(true);
    try {
      await logout();
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) {
        toast.error(error instanceof Error ? error.message : "Failed to logout");
        setSigningOut(false);
        return;
      }
      resetFerno();
    }
    await endSession();
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="Account menu" disabled={signingOut}
          className={cn("ts-sm flex h-8 max-w-full shrink-0 items-center gap-2 rounded-[8px] text-grey-900 transition-colors hover:bg-grey-50", compact ? "w-8 justify-center" : "px-2")}>
          <AccountAvatar initials={initials} />
          {!compact && <><span className="truncate">{name}</span><I.DownFill className="size-3.5 shrink-0 text-grey-400" /></>}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" sideOffset={8}
        className="iris-redesign w-[235px] rounded-[16px] border border-grey-100 bg-white p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.14)] ring-0">
        <DropdownMenuLabel className="flex items-center gap-3 px-2 py-1.5">
          <AccountAvatar initials={initials} large />
          <div className="min-w-0">
            <div className="ts-sm truncate text-grey-900">{name}</div>
            <div className="ts-xs text-grey-400">Free plan</div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-grey-50" />
        <DropdownMenuGroup>
          <DropdownMenuItem className={accountRow} asChild><Link to="/feedback" onClick={onNavigate}><I.ThumbUp2 />Feedback</Link></DropdownMenuItem>
          <DropdownMenuItem className={accountRow} asChild><Link to="/settings/account" onClick={onNavigate}><I.Settings4 />Settings</Link></DropdownMenuItem>
          <DropdownMenuItem className={cn(accountRow, "text-red-600 focus:text-red-600 focus:[&_svg]:text-red-600")} onSelect={handleLogout}><I.Exit />Logout</DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ToolsNav({ compact, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const [open, setOpen] = useState(true);

  return (
    <div className={compact ? "contents" : "flex flex-col gap-2"}>
      {compact ? (
        <div className="h-px w-8 bg-grey-100" />
      ) : (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
          className="ts-xs flex items-center gap-0.5 self-start rounded px-1 text-grey-500 hover:text-grey-900">
          Tools<I.DownFill className={cn("size-3.5 text-grey-300 transition-transform duration-150", !open && "-rotate-90")} />
        </button>
      )}
      {(compact || open) && (
        <nav aria-label="Tools" className="grid gap-0.5">
          {TOOLS.map((item) => <NavItem key={item.to} item={item} compact={compact} onNavigate={onNavigate} />)}
        </nav>
      )}
    </div>
  );
}

function SidebarContent({ compact, onToggle, onNavigate }: { compact?: boolean; onToggle?: () => void; onNavigate?: () => void }) {
  return (
    <div className={cn("flex h-full flex-col gap-4 overflow-y-auto p-3", compact && "items-start")}>
      {compact ? (
        <button type="button" aria-label="Show sidebar" title="Show sidebar" onClick={onToggle}
          className="group/logo relative grid size-8 shrink-0 place-items-center rounded-[8px] hover:bg-grey-50">
          <IrisMark className="size-5 transition-opacity group-hover/logo:opacity-0" />
          <I.SidebarClose className="absolute size-4 rotate-180 text-grey-500 opacity-0 transition-opacity group-hover/logo:opacity-100" />
        </button>
      ) : (
        <div className="flex h-8 shrink-0 items-center justify-between gap-2">
          <Link to="/dashboard" onClick={onNavigate} aria-label="Iris home" className="flex h-8 items-center gap-1.5 rounded-[8px] px-2"><Wordmark /></Link>
          <div className="flex items-center gap-2">
            <Link to="/job-search" onClick={onNavigate} aria-label="Find jobs" title="Find jobs (Ctrl or ⌘K)" className="grid size-[26px] place-items-center rounded-[8px] text-grey-400 hover:bg-grey-50 hover:text-grey-900"><I.Search className="size-4" /></Link>
            {onToggle && <IconBtn label="Hide sidebar" onClick={onToggle}><I.SidebarClose /></IconBtn>}
          </div>
        </div>
      )}
      <nav aria-label="Workspace" className="grid gap-0.5">
        {WORKSPACE.map((item) => <NavItem key={item.to} item={item} compact={compact} onNavigate={onNavigate} />)}
      </nav>
      <ToolsNav compact={compact} onNavigate={onNavigate} />
      <div className="min-h-4 flex-1" />
      <nav aria-label="Account" className="grid gap-0.5">
        {ACCOUNT.map((item) => <NavItem key={item.to} item={item} compact={compact} onNavigate={onNavigate} quiet />)}
        <a href={CHROME_EXTENSION_URL} target="_blank" rel="noreferrer" aria-label="Add to Chrome" title={compact ? "Add to Chrome" : undefined}
          className={cn(compact ? railRow : navRow, inactiveRow, compact ? "text-grey-300" : "text-grey-700")}>
          <I.Plugin2 className={compact ? undefined : "text-grey-300"} />
          {!compact && <><span className="flex-1 truncate">Add to Chrome</span><I.ArrowRightUp className="text-grey-400" /></>}
        </a>
      </nav>
      <AccountMenu compact={compact} onNavigate={onNavigate} />
    </div>
  );
}

function DesktopSidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const reduce = useReducedMotion();
  const [moving, setMoving] = useState(false);
  return (
    <motion.aside initial={false} animate={{ width: collapsed ? 59 : 260 }}
      transition={{ duration: reduce ? 0 : 0.28, ease: [0.32, 0.72, 0, 1] }}
      onAnimationStart={() => setMoving(true)} onAnimationComplete={() => setMoving(false)}
      className={cn("relative hidden shrink-0 border-r border-grey-100 bg-grey-25 lg:block", moving && "overflow-hidden")}>
      <AnimatePresence initial={false}>
        <motion.div key={collapsed ? "rail" : "sidebar"} className={cn("absolute inset-y-0 left-0", collapsed ? "w-[59px]" : "w-[260px]")}
          initial={{ opacity: 0, filter: "blur(2px)" }} animate={{ opacity: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, filter: "blur(2px)" }} transition={{ duration: reduce ? 0 : 0.16 }}>
          <SidebarContent compact={collapsed} onToggle={onToggle} />
        </motion.div>
      </AnimatePresence>
    </motion.aside>
  );
}

function MobileHeader({ drawer, setDrawer }: { drawer: boolean; setDrawer: (value: boolean) => void }) {
  return (
    <div className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b border-grey-50 bg-white/90 px-3 backdrop-blur lg:hidden">
      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetTrigger asChild>
          <button type="button" aria-label="Show sidebar" className="grid size-[26px] place-items-center rounded-[8px] text-grey-400 hover:bg-grey-50 hover:text-grey-900">
            <I.SidebarClose className="size-4 rotate-180" />
          </button>
        </SheetTrigger>
        <SheetContent side="left" showCloseButton={false} aria-describedby={undefined}
          className="iris-redesign gap-0 border-grey-100 bg-grey-25 data-[side=left]:w-[260px]">
          <SheetTitle className="sr-only">App navigation</SheetTitle>
          <SidebarContent onToggle={() => setDrawer(false)} onNavigate={() => setDrawer(false)} />
        </SheetContent>
      </Sheet>
      <Link to="/dashboard" aria-label="Iris home" className="flex items-center gap-1.5"><Wordmark /></Link>
    </div>
  );
}

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(RAIL_KEY) === "1");
  const [drawer, setDrawer] = useState(false);
  const scrollArea = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const section = pathname.startsWith("/settings/") ? pathname : pathname.split("/")[1];
  const navigate = useNavigate();

  useEffect(() => { scrollArea.current?.scrollTo({ top: 0 }); }, [section]);
  useEffect(() => {
    function openSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setDrawer(false);
        navigate("/job-search");
      }
    }
    window.addEventListener("keydown", openSearch);
    return () => window.removeEventListener("keydown", openSearch);
  }, [navigate]);

  function toggleSidebar() {
    localStorage.setItem(RAIL_KEY, collapsed ? "0" : "1");
    setCollapsed(!collapsed);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn(
        "iris-redesign flex h-svh overflow-hidden bg-white",
        collapsed ? "lg:[--iris-sidebar-offset:29.5px]" : "lg:[--iris-sidebar-offset:130px]",
      )}>
        <DesktopSidebar collapsed={collapsed} onToggle={toggleSidebar} />
        <main ref={scrollArea} className="relative min-w-0 flex-1 overflow-y-auto">
          <MobileHeader drawer={drawer} setDrawer={setDrawer} />
          <Outlet />
        </main>
      </div>
    </MotionConfig>
  );
}
