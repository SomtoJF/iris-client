import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, X } from "@/ui/icons";
import {
  forwardRef, useEffect, useId, useRef, useState,
  type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from "react";
import { Link } from "react-router";
import { companyTint } from "@/lib/format";
import { logoSrc } from "@/lib/logo";

export const cn = clsx;

// ---------- Brand
export function Wordmark({ className = "h-6" }: { className?: string }) {
  return <img src="/wordmark.png" alt="Iris" className={cn("w-auto select-none", className)} draggable={false} />;
}
export function Mark({ className = "size-6" }: { className?: string }) {
  return <img src="/mark.png" alt="" aria-hidden className={cn("select-none", className)} draggable={false} />;
}

// ---------- Buttons: 10px corners, black primary, white bordered secondary (the Figma "Profile" / "Weekly" buttons)
type Variant = "solid" | "quiet" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";
const variants: Record<Variant, string> = {
  solid: "bg-ink text-white hover:bg-black shadow-[var(--shadow-xs)]",
  quiet: "bg-sunk text-ink hover:bg-ink/[0.08]",
  outline: "bg-card text-ink border border-line-2 hover:bg-sunk shadow-[var(--shadow-xs)]",
  ghost: "text-ink/60 hover:text-ink hover:bg-ink/[0.05]",
  danger: "bg-bad text-white hover:bg-[#c13a33]",
};
const sizes: Record<Size, string> = {
  sm: "h-7 px-2.5 text-[13px] gap-1.5 rounded-lg",
  md: "h-8 px-3 text-[13.5px] gap-1.5 rounded-[10px]",
  lg: "h-10 px-4 text-[14.5px] gap-2 rounded-[11px]",
};
export function buttonClass(variant: Variant = "solid", size: Size = "md", className?: string) {
  return cn(
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap font-medium transition-[background-color,color,transform,opacity] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
    variants[variant], sizes[size], className,
  );
}
export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean }>(
  function Button({ variant, size, loading, className, children, disabled, ...rest }, ref) {
    return (
      <button ref={ref} type="button" {...rest} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClass(variant, size, className)}>
        {loading && <Spinner />}
        {children}
      </button>
    );
  },
);
export function LinkButton({ to, variant, size, className, children }: { to: string; variant?: Variant; size?: Size; className?: string; children: ReactNode }) {
  return <Link to={to} className={buttonClass(variant, size, className)}>{children}</Link>;
}
export function IconButton({ label, className, children, outline, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; outline?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} {...rest}
      className={cn("grid size-7 shrink-0 place-items-center rounded-lg text-ink/55 transition-colors hover:text-ink disabled:opacity-40 [&_svg]:size-4",
        outline ? "border border-line-2 bg-card shadow-[var(--shadow-xs)] hover:bg-sunk" : "hover:bg-ink/[0.06]", className)}>
      {children}
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={cn("size-4 animate-spin", className)} aria-hidden>
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="2" />
      <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

// ---------- Surfaces
export function Card({ className, children, as: As = "div" }: { className?: string; children: ReactNode; as?: "div" | "section" | "li" }) {
  return <As className={cn("rounded-2xl border border-line bg-card shadow-[var(--shadow-card)]", className)}>{children}</As>;
}
export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div aria-hidden className={cn("skeleton h-3", className)} style={style} />;
}
export function SkeletonRows({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("divide-y divide-line", className)} aria-busy aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="size-7 rounded-[7px]" />
          <div className="flex-1 space-y-2"><Skeleton className="h-3" style={{ width: `${44 + ((i * 17) % 30)}%` }} /><Skeleton className="h-2.5 w-24" /></div>
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}
export function Empty({ icon, title, body, action, className }: { icon: ReactNode; title: string; body?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-14 text-center", className)}>
      <div className="grid size-10 place-items-center rounded-xl border border-line bg-card text-ink/45 shadow-[var(--shadow-xs)] [&_svg]:size-5">{icon}</div>
      <h3 className="t-title mt-4">{title}</h3>
      {body && <p className="mt-1 max-w-[340px] text-[13.5px] text-ink/50">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// ---------- Small marks
export function Dot({ color, className }: { color: string; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2 shrink-0 rounded-[3px]", className)} style={{ background: color }} />;
}
/** Outlined pill with a colour square, like the Figma "Engineering" / "Finance" chips. */
export function Tag({ children, className, color }: { children: ReactNode; className?: string; color?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border border-line-2 bg-card px-2.5 text-[12.5px] text-ink/80", className)}>
      {color && <Dot color={color} />}{children}
    </span>
  );
}
type Tone = "blue" | "green" | "orange" | "red" | "violet" | "grey";
const tones: Record<Tone, string> = {
  blue: "bg-iris-soft text-iris-ink border-iris/15",
  green: "bg-ok-soft text-ok border-ok/15",
  orange: "bg-warn-soft text-warn border-warn/20",
  red: "bg-bad-soft text-bad border-bad/15",
  violet: "bg-violet-soft text-violet border-violet/15",
  grey: "bg-sunk text-ink/55 border-line",
};
/** Tinted label, like the Figma "IN PROGRESS", "FINANCE" and "Closed won" pills. */
export function Pill({ tone = "grey", icon, children, caps, className }: { tone?: Tone; icon?: ReactNode; children: ReactNode; caps?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex h-[22px] items-center gap-1 whitespace-nowrap rounded-md border px-1.5 text-[12px] font-medium [&_svg]:size-3.5",
      caps && "uppercase tracking-[0.03em] text-[11px]", tones[tone], className)}>
      {icon}{children}
    </span>
  );
}
/** Soft grey chip with an icon, like the Figma "9:30am" / "in 5 days" times. */
export function Chip({ icon, children, className }: { icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full bg-sunk px-2 text-[12.5px] tabular-nums text-ink/55 [&_svg]:size-3.5", className)}>
      {icon}{children}
    </span>
  );
}
export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="font-sans text-[12px] text-ink/35">{children}</kbd>;
}
/** The company's real logo when we can find one, its initial otherwise. */
export function CompanyBadge({ name, url, size = 28 }: { name: string; url?: string; size?: number }) {
  const src = logoSrc(url, name);
  const [failed, setFailed] = useState(false);
  const t = companyTint(name);
  const radius = Math.round(size * 0.26);
  if (src && !failed) {
    return (
      <span aria-hidden className="grid shrink-0 place-items-center overflow-hidden border border-line bg-card" style={{ width: size, height: size, borderRadius: radius }}>
        <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="size-full object-cover" draggable={false} />
      </span>
    );
  }
  return (
    <span aria-hidden className="grid shrink-0 place-items-center font-medium"
      style={{ width: size, height: size, borderRadius: radius, background: t.bg, color: t.fg, fontSize: size * 0.43 }}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
/** Square initial avatar, like the Figma "J" for James Smith. */
export function Avatar({ text, className }: { text: string; className?: string }) {
  return <span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-md bg-[#2ea197] text-[11px] font-semibold text-white", className)}>{text}</span>;
}

// ---------- Segmented control (the Figma "Custom / Safe / Standard / Full" switch)
export function Segmented<T extends string>({ value, onChange, options, className, size = "md" }:
  { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; icon?: ReactNode }[]; className?: string; size?: "sm" | "md" }) {
  const id = useId();
  return (
    <div role="radiogroup" className={cn("inline-flex rounded-xl bg-sunk p-[3px]", className)}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cn("relative flex items-center gap-1.5 whitespace-nowrap rounded-[9px] font-medium transition-colors [&_svg]:size-4",
            size === "sm" ? "h-6 px-2.5 text-[12.5px]" : "h-7 px-3 text-[13px]",
            value === o.value ? "text-ink" : "text-ink/50 hover:text-ink")}>
          {value === o.value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-[9px] bg-card shadow-[0_1px_2px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.05)]" transition={{ type: "spring", stiffness: 520, damping: 38 }} />}
          <span className="relative flex items-center gap-1.5">{o.icon}{o.label}</span>
        </button>
      ))}
    </div>
  );
}

// ---------- Form fields
export function Field({ label, hint, error, children, className, htmlFor, optional }:
  { label: string; hint?: ReactNode; error?: string; children: ReactNode; className?: string; htmlFor?: string; optional?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-[13px] text-ink/55">{label}{optional && <span className="text-ink/35"> · optional</span>}</label>
      {children}
      {error ? <p className="text-[12.5px] text-bad">{error}</p> : hint ? <p className="text-[12.5px] text-ink/45">{hint}</p> : null}
    </div>
  );
}
const fieldBase = "w-full rounded-[10px] border border-line-2 bg-card px-3 text-[14px] text-ink placeholder:text-ink/35 shadow-[var(--shadow-xs)] outline-none transition-[border-color,box-shadow] focus:border-iris focus:shadow-[0_0_0_3px_var(--color-iris-soft)] aria-[invalid=true]:border-bad";
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} {...rest} className={cn(fieldBase, "h-9", className)} />;
});
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...rest }, ref) {
  return <textarea ref={ref} {...rest} className={cn(fieldBase, "min-h-28 resize-y py-2.5 leading-[1.55]", className)} />;
});
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...rest} className={cn(fieldBase, "h-9 appearance-none pr-9", className)}>{children}</select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink/40" aria-hidden />
    </div>
  );
}
/** Free-text list: type and press Enter (or comma) to add, Backspace on empty to remove the last one. */
export function TagInput({ value, onChange, placeholder, label }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; label: string }) {
  const [draft, setDraft] = useState("");
  const add = () => { const t = draft.trim().replace(/,$/, ""); if (t && !value.includes(t)) onChange([...value, t]); setDraft(""); };
  return (
    <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-[10px] border border-line-2 bg-card px-1.5 py-1 shadow-[var(--shadow-xs)] focus-within:border-iris">
      {value.map((t) => (
        <span key={t} className="inline-flex h-6 items-center gap-1 rounded-md bg-sunk pl-2 pr-1 text-[13px] text-ink/80">
          {t}
          <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))} className="grid size-4 place-items-center rounded text-ink/40 hover:bg-ink/10 hover:text-ink"><X className="size-3" /></button>
        </span>
      ))}
      <input aria-label={label} value={draft} placeholder={value.length ? "" : placeholder} onChange={(e) => setDraft(e.target.value)} onBlur={add}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); }
          if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
        }}
        className="h-6 min-w-24 flex-1 bg-transparent px-1 text-[14px] outline-none placeholder:text-ink/35" />
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cn("relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors", checked ? "bg-iris" : "bg-ink/15")}>
      <motion.span className="absolute top-[2px] size-[18px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.2)]"
        animate={{ left: checked ? 18 : 2 }} transition={{ type: "spring", stiffness: 600, damping: 36 }} />
    </button>
  );
}
export function Checkbox({ checked, onChange, label, indeterminate }: { checked: boolean; onChange: (v: boolean) => void; label: string; indeterminate?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={indeterminate ? "mixed" : checked} aria-label={label}
      onClick={(e) => { e.stopPropagation(); onChange(!checked); }}
      className={cn("grid size-4 shrink-0 place-items-center rounded-[5px] border transition-colors",
        checked || indeterminate ? "border-iris bg-iris text-white" : "border-line-2 bg-[#f7f7f8] hover:border-ink/25")}>
      {indeterminate ? <span className="h-0.5 w-2 rounded bg-white" /> : checked && <Check className="size-3" />}
    </button>
  );
}
export function Chips<T extends string>({ value, onChange, options, multiple }:
  { value: T[]; onChange: (v: T[]) => void; options: { value: T; label: string }[]; multiple?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button key={o.value} type="button" aria-pressed={on}
            onClick={() => onChange(multiple ? (on ? value.filter((v) => v !== o.value) : [...value, o.value]) : [o.value])}
            className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13.5px] transition-colors",
              on ? "border-iris bg-iris-soft text-iris-ink" : "border-line-2 bg-card text-ink/70 hover:text-ink")}>
            {on && <Check className="size-3.5" />}{o.label}
          </button>
        );
      })}
    </div>
  );
}

// ---------- Popover menu (the Figma "Change status" / "Show" menus)
/**
 * Keyboard for a menu: when it opens, the first item (or the checked one) is focused; arrow keys move,
 * Home/End jump, Escape closes and hands focus back to the button that opened it, Tab closes.
 */
export function useMenuKeys(menu: { current: HTMLElement | null }, open: boolean, close: () => void, trigger?: { current: HTMLElement | null }) {
  useEffect(() => {
    if (!open) return;
    const back = (trigger?.current ?? document.activeElement) as HTMLElement | null;
    const items = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([disabled])') ?? [])];
    const first = requestAnimationFrame(() => { const xs = items(); (xs.find((x) => x.getAttribute("aria-checked") === "true" || x.dataset.active === "true") ?? xs[0])?.focus({ preventScroll: true }); });
    const key = (e: KeyboardEvent) => {
      const xs = items(); if (!xs.length) return;
      const i = xs.indexOf(document.activeElement as HTMLElement);
      if (e.key === "ArrowDown") { e.preventDefault(); xs[(i + 1) % xs.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); xs[(i - 1 + xs.length) % xs.length].focus(); }
      else if (e.key === "Home") { e.preventDefault(); xs[0].focus(); }
      else if (e.key === "End") { e.preventDefault(); xs[xs.length - 1].focus(); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); back?.focus?.(); }
      else if (e.key === "Tab") close();
    };
    // Capture: Escape closes the menu before it reaches the dialog or panel the menu sits in.
    document.addEventListener("keydown", key, true);
    return () => { cancelAnimationFrame(first); document.removeEventListener("keydown", key, true); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function Menu({ trigger, children, align = "start", side = "bottom", className }:
  { trigger: (p: { open: boolean; toggle: () => void }) => ReactNode; children: (close: () => void) => ReactNode; align?: "start" | "end"; side?: "top" | "bottom"; className?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  useMenuKeys(list, open, () => setOpen(false), opener);
  return (
    <div ref={box} className="relative inline-flex">
      {trigger({ open, toggle: () => { opener.current = document.activeElement as HTMLElement; setOpen((o) => !o); } })}
      <AnimatePresence>
        {open && (
          <motion.div role="menu" ref={list}
            initial={{ opacity: 0, scale: 0.97, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.1 } }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: `${side === "top" ? "bottom" : "top"} ${align === "end" ? "right" : "left"}` }}
            className={cn("absolute z-40", side === "top" ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]", " min-w-[210px] rounded-2xl bg-card p-1.5 shadow-[var(--shadow-float)]", align === "end" ? "right-0" : "left-0", className)}>
            {children(() => setOpen(false))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
export function MenuItem({ children, onClick, active, icon, hint, danger }:
  { children: ReactNode; onClick: () => void; active?: boolean; icon?: ReactNode; hint?: ReactNode; danger?: boolean }) {
  return (
    <button type="button" role="menuitem" onClick={onClick}
      className={cn("flex h-8 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-left text-[13.5px] transition-colors hover:bg-sunk [&_svg]:size-4",
        danger ? "text-bad" : "text-ink")}>
      {icon && <span className={cn("shrink-0", danger ? "" : "text-ink/50")}>{icon}</span>}
      <span className="flex-1">{children}</span>
      {hint && <span className="text-[12.5px] tabular-nums text-ink/35">{hint}</span>}
      {active && <Check className="text-ink/70" />}
    </button>
  );
}
export const MenuLabel = ({ children }: { children: ReactNode }) => <div className="px-2.5 pb-1 pt-1.5 text-[12.5px] text-ink/40">{children}</div>;
export const MenuRule = () => <div className="-mx-1.5 my-1.5 h-px bg-line" />;

// ---------- Side sheet
export function Sheet({ open, onClose, title, children, width = 520 }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; width?: number }) {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div className="absolute inset-0 bg-black/10" onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} />
          <motion.aside role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined}
            className="absolute inset-y-2 right-2 flex max-w-[calc(100vw-16px)] flex-col overflow-hidden rounded-[18px] bg-card shadow-[var(--shadow-float)]"
            style={{ width }}
            initial={reduce ? { opacity: 0 } : { x: 32, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { x: 24, opacity: 0, transition: { duration: 0.14 } }}
            transition={{ type: "spring", stiffness: 420, damping: 40 }}>
            <header className="flex h-12 items-center justify-between gap-4 border-b border-line px-4">
              <div className="min-w-0 truncate text-[13.5px] text-ink/55">{title}</div>
              <IconButton label="Close" onClick={onClose}><X /></IconButton>
            </header>
            <div className="flex-1 overflow-y-auto">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

// ---------- Motion
/** Fades up the first time it scrolls into view (Notchwork's Rise). */
export function Rise({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div className={className}
      initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay }}>
      {children}
    </motion.div>
  );
}
