// Building blocks for the Figma Section 2 screens. Every size, radius and colour here comes from the file;
// comments name the Figma layer when it isn't obvious.
import { MailArt, type ArtName } from "./art";
import { AnimatePresence, motion } from "motion/react";
import { TextMorph } from "torph/react";
import { forwardRef, useId, useRef, useState, useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from "react";
import { logoSrc } from "@/lib/logo";
import { CompanyName } from "./related";
import { companyTint } from "@/lib/format";
import { cn, useMenuKeys } from "@/ui";
import { Popup, ROW, RowIcon, Tick } from "./popup";
import type { AppStatus, MailKind, ResponseStatus } from "@/lib/api";
import {
  Alert, ArrowRightUp, Search, CheckCircle, CircleDash, CircleDotDashed, Close, CloseCircle, Document2, Loading, MinusCircle, PauseCircle, Phone, Building, LinkIcon,
} from "./icons";

export { cn };

// ---------- Brand: the iris mark, exported from the sidebar's logo frame
export function IrisMark({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className={cn("shrink-0 text-purple-400", className)}>
      <path fill="currentColor" stroke="currentColor" strokeWidth={0.3} d="M13.6784 1.59985C16.2631 1.63072 18.3726 3.75619 18.3845 6.33351L18.386 13.6673C18.3743 16.245 16.2627 18.3687 13.6772 18.3976L6.32188 18.4002C3.73713 18.3693 1.62769 16.2438 1.61576 13.6665L1.61426 6.33275C1.62602 3.75502 3.73755 1.63131 6.32305 1.60244L13.6784 1.59985ZM13.7647 2.44074C11.6863 2.42589 10.0001 4.11477 10.0001 6.20611C10.0001 4.11477 8.31452 2.4279 6.23661 2.44275C4.15737 2.46269 2.46132 4.16724 2.45298 6.2424C2.44656 8.3173 4.13201 10 6.21726 10C4.13201 10 2.44722 11.6825 2.45448 13.7569C2.46274 15.8317 4.15704 17.5377 6.23561 17.5593C8.31402 17.5741 10.0001 15.8853 10.0001 13.7939C10.0001 15.8853 11.6858 17.5721 13.7637 17.5573C15.843 17.5373 17.539 15.8328 17.5473 13.7576C17.5537 11.6832 15.8691 10.0008 13.7845 10C15.8691 9.99917 17.5531 8.31697 17.5458 6.24315C17.5375 4.16833 15.8432 2.46235 13.7647 2.44074Z" />
    </svg>
  );
}

// ---------- Buttons
// One shape everywhere: r10, 16px icon, 6px gap, ts-sm. Two heights only:
//   md = 38px, anything on the page itself (title-row action, toolbars, empty states). Matches the 38px search/view buttons.
//   sm = 32px, anything inside a row, a panel or a strip.
// dark = the one primary action (Apply). outline = every secondary action. quiet = row actions (Grey/50).
// danger = Delete. ghost = low-emphasis text button. "raised" is kept as a name but now renders as outline,
// so Last 7 days / Review matches match the toolbar buttons beside them.
type Variant = "dark" | "quiet" | "raised" | "outline" | "danger" | "ghost";
const VARIANT: Record<Variant, string> = {
  dark: "bg-grey-900 text-white hover:bg-black [&_svg]:text-white",
  quiet: "bg-grey-50 text-grey-900 hover:bg-grey-100",
  raised: "border border-grey-100 bg-white text-grey-900 hover:bg-grey-25 [&_svg]:text-grey-500",
  outline: "border border-grey-100 bg-white text-grey-900 hover:bg-grey-25 [&_svg]:text-grey-500",
  danger: "border border-grey-100 bg-white text-red-600 hover:bg-red-50 [&_svg]:text-red-600",
  ghost: "text-grey-500 hover:bg-grey-50 hover:text-grey-900 [&_svg]:text-grey-400",
};
const SIZE = { sm: "h-8 px-2.5 gap-1.5", md: "h-[38px] px-3 gap-1.5" };
export const Btn = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof SIZE }>(
  function Btn({ variant = "quiet", size = "sm", className, children, ...rest }, ref) {
    return (
      <button ref={ref} type="button" {...rest}
        className={cn("ts-sm inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-[10px] transition-[background-color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
          VARIANT[variant], SIZE[size], className)}>
        {children}
      </button>
    );
  },
);
/** 38px square toolbar button with a 20px icon (the search button beside the tabs). */
export function ToolButton({ label, active, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button type="button" aria-label={label} data-tip={label} aria-pressed={active} {...rest}
      className={cn("grid size-[38px] shrink-0 place-items-center rounded-[10px] border border-grey-100 text-grey-900 transition-colors hover:bg-grey-25 [&_svg]:size-5", active && "bg-grey-50", className)}>
      {children}
    </button>
  );
}
/** Collapsed: the 38px search button. Open: a 260px field (or full width with `always`). */
export function SearchBox({ value, onChange, placeholder, always }: { value: string; onChange: (v: string) => void; placeholder: string; always?: boolean }) {
  const [open, setOpen] = useState(always || !!value);
  if (!open) return <ToolButton label="Search" onClick={() => setOpen(true)}><Search /></ToolButton>;
  return (
    <label className={cn("ts-sm flex h-[38px] items-center gap-2 rounded-[10px] border border-grey-100 px-3 text-grey-400 focus-within:border-grey-300 [&_svg]:size-5 [&_svg]:shrink-0", always ? "w-full max-w-[490px]" : "w-[260px]")}>
      <Search /><input autoFocus={!always} value={value} onChange={(e) => onChange(e.target.value)} onBlur={() => !value && !always && setOpen(false)}
        placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-grey-900 outline-none placeholder:text-grey-400" />
    </label>
  );
}
export function IconBtn({ label, kbd, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; kbd?: string }) {
  return (
    <button type="button" aria-label={label} data-tip={label} data-tip-kbd={kbd} {...rest}
      className={cn("grid size-[26px] shrink-0 place-items-center rounded-[8px] text-grey-400 transition-colors hover:bg-grey-50 hover:text-grey-900 [&_svg]:size-4", className)}>
      {children}
    </button>
  );
}

// ---------- Page frame: title row, 32/40 padding, 24 gap
export function Page({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-8 px-5 py-6 sm:px-10 sm:py-8", className)}>
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="ts-title text-grey-900">{title}</h1>
        {action}
      </div>
      {children}
    </div>
  );
}

// ---------- Tabs: "To review 5" (active = Grey/50 fill, r10, 8/12)
/** Tabs: the Grey/50 pill slides to the selected tab instead of jumping. Counts morph in place. */
export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { value: T; label: string; count?: number }[] }) {
  const id = useId();
  return (
    <div role="tablist" className="flex min-w-0 items-center gap-1 overflow-x-auto no-scrollbar">
      {tabs.map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cn("ts-sm relative flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-3 text-grey-900 transition-colors", value !== t.value && "hover:bg-grey-25")}>
          {value === t.value && <motion.span layoutId={`tab-${id}`} className="absolute inset-0 rounded-[10px] bg-grey-50" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
          <span className="relative">{t.label}</span>{t.count !== undefined && <span className="relative tabular-nums text-grey-400"><TextMorph>{String(t.count)}</TextMorph></span>}
        </button>
      ))}
    </div>
  );
}

/** List / board switch: a 38px bordered pair, the selected half filled Grey/50. */
export function ViewSwitch<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon: ReactNode }[] }) {
  return (
    <div className="flex h-[38px] shrink-0 items-center gap-px rounded-[10px] border border-grey-100 p-px">
      {options.map((o) => (
        <button key={o.value} type="button" aria-label={o.label} data-tip={o.label} aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cn("grid size-[34px] place-items-center rounded-[9px] text-grey-900 transition-colors [&_svg]:size-[18px]", value === o.value ? "bg-grey-50" : "text-grey-500 hover:text-grey-900")}>
          {o.icon}
        </button>
      ))}
    </div>
  );
}

// ---------- Checkbox: 14px, r4, Grey/200 border (Grey/300 in the header row)
export function Check({ checked, onChange, label, header, indeterminate }: { checked: boolean; onChange: (v: boolean) => void; label: string; header?: boolean; indeterminate?: boolean }) {
  return (
    <span className="grid size-[38px] shrink-0 place-items-center">
      <button type="button" role="checkbox" aria-checked={indeterminate ? "mixed" : checked} aria-label={label}
        onClick={(e) => { e.stopPropagation(); onChange(!checked); }}
        className={cn("grid size-3.5 place-items-center rounded-[4px] border transition-colors",
          checked || indeterminate ? "border-purple-400 bg-purple-400" : header ? "border-grey-300 hover:border-grey-500" : "border-grey-200 hover:border-grey-400")}>
        {indeterminate ? <span className="h-0.5 w-2 rounded bg-white" /> : checked && <svg viewBox="0 0 12 12" className="size-2.5 text-white"><path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      </button>
    </span>
  );
}

// ---------- Logos: 32px r8 in tables and panels, 20px r5 in the inbox
export function Logo({ name, url, size = 32 }: { name: string; url?: string; size?: 20 | 24 | 32 }) {
  const src = logoSrc(url, name);
  const [failed, setFailed] = useState(false);
  const t = companyTint(name);
  const r = `calc(${size === 20 ? 5 : 8}px * var(--smooth, 1))`; // scaled for corner smoothing, see index.css
  if (src && !failed) {
    return <img src={src} alt="" aria-hidden loading="lazy" onError={() => setFailed(true)} draggable={false}
      className="shrink-0 bg-white object-cover" style={{ width: size, height: size, borderRadius: r }} />;
  }
  return <span aria-hidden className="grid shrink-0 place-items-center font-semibold" style={{ width: size, height: size, borderRadius: r, background: t.bg, color: t.fg, fontSize: size * 0.42 }}>{name.slice(0, 1).toUpperCase()}</span>;
}

/** The external link style: Light Blue/600 text with a soft underline that darkens on hover, then a 16px
 *  arrow-right-up. No fill or border (changed from Figma node 1326:7242 at your request). Every external link uses it. */
export const hostOf = (url?: string | null) => { if (!url) return null; try { return new URL(url.startsWith("http") ? url : `https://${url}`).hostname.replace(/^www\./, ""); } catch { return null; } };
export function LinkPill({ href, children, className }: { href: string; children?: ReactNode; className?: string }) {
  const url = href.startsWith("http") || href.startsWith("mailto:") ? href : `https://${href}`;
  return (
    <a href={url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
      className={cn("ts-sm group/link inline-flex h-6 min-w-0 max-w-full shrink-0 items-center gap-0.5 rounded-[4px] text-sky-600 transition-colors hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-sky-400", className)}>
      <span className="truncate underline decoration-sky-600/35 decoration-[1px] underline-offset-[3px] transition-[text-decoration-color] group-hover/link:decoration-sky-600">{children ?? hostOf(href) ?? href}</span>
      <ArrowRightUp className="size-4 shrink-0" />
    </a>
  );
}

/** Title over company, the two-line cell every table and panel uses. */
export function JobTitle({ title, company, url, size = "sm" }: { title: string; company: string; url?: string; size?: "sm" | "md" }) {
  return (
    <div className="min-w-0">
      <div className={cn("truncate text-grey-900", size === "md" ? "ts-md-bold" : "ts-sm")}>{title}</div>
      <div className="ts-sm truncate text-grey-400"><CompanyName name={company} url={url} /></div>
    </div>
  );
}

// ---------- Status pills (Grey/Blue/Green/… 50 fill, 600 text, r6, 2/6, 16px icon)
export type Tone = "grey" | "blue" | "sky" | "green" | "orange" | "red" | "purple" | "pink";
const TONE: Record<Tone, string> = {
  grey: "bg-grey-50 text-grey-600", blue: "bg-blue-50 text-blue-600", sky: "bg-sky-50 text-sky-600", green: "bg-green-50 text-green-600",
  orange: "bg-orange-50 text-orange-600", red: "bg-red-50 text-red-600", purple: "bg-purple-50 text-purple-600", pink: "bg-pink-50 text-pink-600",
};
/** Icon colour for each tone: the same text colour the pill uses, so a menu icon matches its badge. */
export const TONE_TEXT: Record<Tone, string> = {
  grey: "text-grey-500", blue: "text-blue-600", sky: "text-sky-600", green: "text-green-600",
  orange: "text-orange-600", red: "text-red-600", purple: "text-purple-600", pink: "text-pink-600",
};
export function Pill({ tone, icon, children, className }: { tone: Tone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return <span className={cn("ts-sm inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] px-1.5 [&_svg]:size-4", TONE[tone], className)}>{icon}{children}</span>;
}

export const APP_STATUS: Record<AppStatus, { label: string; tone: Tone; icon: ReactNode }> = {
  started: { label: "Starting", tone: "blue", icon: <CircleDotDashed /> },
  queued: { label: "Queued", tone: "grey", icon: <CircleDash /> },
  processing: { label: "Applying", tone: "purple", icon: <Loading className="animate-spin [animation-duration:2.4s]" /> },
  applied: { label: "Applied", tone: "green", icon: <CheckCircle /> },
  blocked: { label: "Needs attention", tone: "orange", icon: <Alert /> },
  halted: { label: "Paused", tone: "orange", icon: <PauseCircle /> },
  failed: { label: "Failed", tone: "red", icon: <CloseCircle /> },
  cancelled: { label: "Cancelled", tone: "grey", icon: <MinusCircle /> },
};
export const StatusPill = ({ status }: { status: AppStatus }) => { const s = APP_STATUS[status]; return <Pill tone={s.tone} icon={s.icon}>{s.label}</Pill>; };

// Reply: a 10px r3 square and the label (Figma "Frame 2147226720").
export const REPLY: Record<ResponseStatus, { label: string; color: string }> = {
  none: { label: "No reply yet", color: "var(--color-grey-400)" },
  interviewing: { label: "Interviewing", color: "var(--color-yellow-500)" },
  offer: { label: "Offer", color: "var(--color-blue-500)" },
  offer_accepted: { label: "Accepted", color: "var(--color-green-600)" },
  rejected: { label: "Rejected", color: "var(--color-red-500)" },
  ghosted: { label: "No response", color: "var(--color-grey-300)" },
};
export const Square = ({ color, className }: { color: string; className?: string }) =>
  <span aria-hidden className={cn("inline-block size-2.5 shrink-0 rounded-[3px]", className)} style={{ background: color }} />;
export function ReplyLabel({ reply }: { reply: ResponseStatus }) {
  const r = REPLY[reply];
  return <span className="ts-sm inline-flex items-center gap-2 whitespace-nowrap text-grey-800"><Square color={r.color} />{r.label}</span>;
}

export const MAIL: Record<MailKind, { label: string; tone: Tone; icon: ReactNode }> = {
  received: { label: "Pending", tone: "sky", icon: <PauseCircle /> },
  reply: { label: "Needs attention", tone: "orange", icon: <Alert /> },
  interview: { label: "Scheduled", tone: "purple", icon: <CircleDotDashed /> },
  assessment: { label: "Assessment", tone: "pink", icon: <Document2 /> },
  offer: { label: "Offer", tone: "green", icon: <CheckCircle /> },
  rejection: { label: "Rejected", tone: "red", icon: <CloseCircle /> },
};

// ---------- Chips in panel headers ("Design", "London, UK", "Full-time"): r12, Grey/100 hairline, 18px icon
export function Chip({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return <span className="ts-sm inline-flex h-[29px] shrink-0 items-center gap-2 rounded-[12px] border-[0.66px] border-grey-100 px-2 text-grey-700 [&_svg]:size-[18px] [&_svg]:text-grey-400">{icon}{children}</span>;
}

// ---------- Tables: header row Grey/50 r10, rows split by Grey/50 hairlines
export function TableHead({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("ts-sm flex h-11 items-center rounded-[10px] bg-grey-50 px-2 text-grey-500", className)}>{children}</div>;
}
export function GroupRow({ label, className, children }: { label: string; className?: string; children?: ReactNode }) {
  return <div className={cn("ts-sm flex h-9 items-center rounded-[10px] px-2 text-grey-500", className)}>{children}<span className="px-3">{label}</span></div>;
}
export function Footer({ shown, total }: { shown: number; total: number }) {
  return <div className="ts-sm text-grey-400">{total ? `1–${shown} of ${total}` : "Nothing here yet"}</div>;
}

// ---------- Right panel: 440 wide, white, Grey/100 left rule, 24/20 padding. From 1280px wide it sits beside the
// page and the page narrows to make room; below that it floats over the page.
// Beside the page, the space it takes grows from 0 to 440 on the drawer curve (same as the sidebar), so the table
// narrows in step with the panel arriving instead of snapping in one frame. Floating, it slides in 16px and fades.
const WIDE = "(min-width: 1280px)";
const onWide = (cb: () => void) => { const m = matchMedia(WIDE); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
const useWide = () => useSyncExternalStore(onWide, () => matchMedia(WIDE).matches, () => false);
const PANEL = "flex flex-col overflow-y-auto border-l border-grey-100 bg-white";
export function SidePanel({ open, children, label }: { open: boolean; children: ReactNode; label: string }) {
  const wide = useWide();
  return (
    <AnimatePresence initial={false}>
      {open && (wide ? (
        <motion.div key="beside" className="sticky top-0 h-svh shrink-0 overflow-hidden"
          initial={{ width: 0 }} animate={{ width: 440 }} exit={{ width: 0, transition: { duration: 0.18, ease: [0.32, 0.72, 0, 1] } }}
          transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}>
          <motion.aside aria-label={label} className={cn(PANEL, "h-full w-[440px]")}
            initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.18, delay: 0.04 } }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
            {children}
          </motion.aside>
        </motion.div>
      ) : (
        <motion.aside key="over" aria-label={label}
          initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12, transition: { duration: 0.12 } }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={cn(PANEL, "fixed inset-y-0 right-0 z-40 w-[min(440px,100vw)] shadow-[-12px_0_40px_-16px_rgba(0,0,0,0.12)]")}>
          {children}
        </motion.aside>
      ))}
    </AnimatePresence>
  );
}
export function PanelHead({ logo, title, company, url, onClose, children }: { logo?: ReactNode; title: string; company: string; url?: string; onClose: () => void; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        {logo}
        <div className="min-w-0 flex-1"><JobTitle title={title} company={company} url={url} size="md" /></div>
        <IconBtn label="Close" kbd="Esc" onClick={onClose} className="size-7 self-start [&_svg]:size-5"><Close /></IconBtn>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
export const Rule = () => <div className="h-px shrink-0 bg-grey-50" />;
export function PanelSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="flex flex-col gap-2"><h3 className="ts-sm-bold text-grey-900">{title}</h3>{children}</section>;
}
/** "Confidence 89%": a 120px label column with an 18px icon. */
export function Detail({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-6 items-center gap-4">
      <span className="ts-sm flex w-[120px] shrink-0 items-center gap-2 text-grey-500 [&_svg]:size-[18px] [&_svg]:text-grey-400">{icon}{label}</span>
      <div className="ts-sm min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Underline tabs inside panels: "Answers 4 · Cover letter · Activity". */
export function PanelTabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { value: T; label: string; count?: number }[] }) {
  return (
    <div role="tablist" className="flex gap-3 border-b border-grey-50">
      {tabs.map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cn("-mb-px flex items-center gap-1.5 border-b pb-2", value === t.value ? "ts-sm-bold border-grey-900 text-grey-900" : "ts-sm border-transparent text-grey-500 hover:text-grey-900")}>
          {t.label}{t.count !== undefined && <span className="ts-sm text-grey-400">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Empty states: one of the Figma mail illustrations (art.tsx), a title, one line of why, and the next step.
 *  Sits on the grey-25 surface the panels use for body cards, so it reads as part of the page, not a hole in it. */
export function EmptyState({ art, title, body, action, className }: { art: ArtName; title: string; body?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center rounded-[24px] bg-grey-25 px-6 py-16 text-center", className)}>
      <MailArt name={art} className="size-[60px]" />
      <div className="ts-md-bold mt-4 text-grey-900">{title}</div>
      {body && <p className="ts-sm mt-1 max-w-[380px] text-pretty text-grey-500">{body}</p>}
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}
export const Shimmer = ({ className }: { className?: string }) => <div className={cn("skeleton rounded-[10px]", className)} />;

/** The purple Autopilot strip used on Overview and Matches. */
export function AutopilotStrip({ icon, children, action }: { icon: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center gap-3 rounded-[18px] bg-purple-50 py-2 pl-4 pr-2">
      <span className="shrink-0 text-purple-300 [&_svg]:size-[18px]">{icon}</span>
      <div className="ts-sm min-w-0 flex-1 text-purple-400">{children}</div>
      {action}
    </div>
  );
}

export function category(title: string) {
  const t = title.toLowerCase();
  if (/design|ux|ui\b|product designer/.test(t)) return "Design";
  if (/engineer|developer|frontend|backend|software/.test(t)) return "Engineering";
  if (/research/.test(t)) return "Research";
  if (/product manager|pm\b/.test(t)) return "Product";
  if (/data|analyst/.test(t)) return "Data";
  return "Other";
}
export const ago = (iso?: string | null) => {
  if (!iso) return "";
  const m = Math.round((Date.now() - +new Date(iso)) / 6e4);
  if (m < 1) return "just now";
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24); if (d < 7) return d === 1 ? "yesterday" : `${d} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};
/** Today / Yesterday / This week / Earlier, for the grey group rows. */
export function dayGroup(iso: string) {
  const d = new Date(iso); const t = new Date(); t.setHours(0, 0, 0, 0);
  const diff = Math.floor((+t - +new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return diff <= 0 ? "Today" : diff === 1 ? "Yesterday" : diff < 7 ? "This week" : "Earlier";
}
export function groupBy<T>(xs: T[], key: (x: T) => string) {
  const out: { label: string; items: T[] }[] = [];
  for (const x of xs) { const k = key(x); const g = out.find((o) => o.label === k); g ? g.items.push(x) : out.push({ label: k, items: [x] }); }
  return out;
}

// ---------- Menus: rows on the shared floating layer (popup.tsx), so tables and panels never clip them.
export function Menu({ trigger, children, align, side, className = "w-[220px]" }: {
  trigger: (p: { open: boolean; toggle: () => void }) => ReactNode; children: (close: () => void) => ReactNode; align?: "start" | "end"; side?: "top" | "bottom"; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLSpanElement>(null), list = useRef<HTMLDivElement>(null), opener = useRef<HTMLElement | null>(null);
  const close = () => setOpen(false);
  useMenuKeys(list, open, close, opener);
  return (
    <span ref={anchor} className="relative inline-flex">
      {trigger({ open, toggle: () => { opener.current = document.activeElement as HTMLElement; setOpen((o) => !o); } })}
      <Popup open={open} anchor={anchor} layer={list} onClose={close} align={align} side={side} className={className} role="menu" cap={560}>
        <div className="flex min-h-0 flex-col overflow-y-auto">{children(close)}</div>
      </Popup>
    </span>
  );
}
/** A menu row. The icon takes the text's colour (a red row has a red icon). Only colours that carry meaning differ: a reply's
 *  Square, or a status icon's `tone`, which match the pill in the table. `removable` is for filters: the chosen row goes grey with an ×. */
export function MenuItem({ children, onClick, active, icon, tone, danger, removable }: { children: ReactNode; onClick: () => void; active?: boolean; icon?: ReactNode; tone?: Tone; danger?: boolean; removable?: boolean }) {
  return (
    <button type="button" role="menuitem" data-active={active || undefined} onClick={onClick}
      className={cn(ROW, "group/mi transition-colors hover:bg-grey-50 focus-visible:bg-grey-50", danger ? "text-red-600" : active && removable ? "text-grey-400" : "text-grey-900")}>
      {icon && <RowIcon className={cn(tone && TONE_TEXT[tone], active && removable && "opacity-50")}>{icon}</RowIcon>}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {active && (removable
        ? <span aria-label="Remove filter" className="grid size-4 shrink-0 place-items-center"><Close className="size-3.5" /></span>
        : <Tick />)}
    </button>
  );
}
export const MenuRule = () => <div className="my-1 h-px shrink-0 bg-grey-50" />;

// ---------- Where an interview happens. Online ones show the meeting app's own logo, read from the link.
const APPS: [RegExp, string, string][] = [
  [/(^|\.)meet\.google\.com/i, "Google Meet", "/logos/google-meet.svg"],
  [/(^|\.)zoom\.(us|com)/i, "Zoom", "/logos/zoom.svg"],
  [/teams\.(microsoft|live)\.com/i, "Microsoft Teams", "/logos/microsoft-teams.svg"],
];
export function meetingApp(location: string) {
  const host = location.replace(/^https?:\/\//, "").split("/")[0];
  const hit = APPS.find(([re]) => re.test(host));
  return hit ? { name: hit[1], logo: hit[2] } : null;
}
/** Label and icon for an interview's format: the meeting app for online ones, else phone or in person. */
export function interviewFormat(iv: { format: "video" | "phone" | "onsite"; location: string }) {
  if (iv.format === "phone") return { label: "Phone", icon: <Phone /> };
  if (iv.format === "onsite") return { label: "In person", icon: <Building /> };
  const app = meetingApp(iv.location);
  return app ? { label: app.name, icon: <img src={app.logo} alt="" className="size-4 shrink-0 object-contain" /> } : { label: "Online meeting", icon: <LinkIcon /> };
}
