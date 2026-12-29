// Form pieces for the settings-style pages (Autopilot, Answer bank, Find jobs, Settings).
// Same language as the rest of v2: r10 corners, Grey/100 borders, 38px controls (the toolbar height),
// ts-sm text, Grey/400 placeholders, Purple focus.
import { useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/ui";
import { FIELD } from "./select";
import * as I from "./icons";

export { DateInput, Select } from "./select";

export { FIELD };

export function Input({ className, icon, ...p }: InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode }) {
  if (!icon) return <input {...p} className={cn(FIELD, "h-[38px] px-3", className)} />;
  return (
    <label className="relative block">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-grey-400 [&_svg]:size-4">{icon}</span>
      <input {...p} className={cn(FIELD, "h-[38px] pl-9 pr-3", className)} />
    </label>
  );
}
export const Textarea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) =>
  <textarea {...p} className={cn(FIELD, "min-h-24 resize-y px-3 py-2", className)} />;

/** Free text that turns into chips on Enter or comma. Backspace on an empty input removes the last one. */
export function TagInput({ value, onChange, placeholder, label }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; label: string }) {
  const [text, setText] = useState("");
  const add = () => { const t = text.trim().replace(/,$/, ""); if (t && !value.includes(t)) onChange([...value, t]); setText(""); };
  return (
    <div className={cn(FIELD, "flex min-h-[38px] flex-wrap items-center gap-1.5 px-1.5 py-1.5 focus-within:border-purple-300 focus-within:ring-[3px] focus-within:ring-purple-50")}>
      {value.map((v) => (
        <span key={v} className="ts-sm inline-flex h-6 items-center gap-1 rounded-[6px] bg-grey-50 pl-2 pr-1 text-grey-900">
          {v}
          <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))} className="grid size-4 place-items-center rounded-[4px] text-grey-400 hover:bg-grey-100 hover:text-grey-900"><I.Close className="size-3" /></button>
        </span>
      ))}
      <input aria-label={label} value={text} placeholder={value.length ? "" : placeholder} onChange={(e) => setText(e.target.value)} onBlur={add}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); }
          else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
        }}
        className="h-6 min-w-[120px] flex-1 bg-transparent px-1.5 outline-none placeholder:text-grey-400" />
    </div>
  );
}

/** Figma node 1384:18117 (Autopilot, Preferences): a selectable chip. 32 high, 10px sides, r10, Inter Medium 14.
 *  On: Purple/400 fill, white text. Off: Grey/50 fill, Grey/600 text. No border, no check mark. */
export const chip = (on: boolean) => cn("ts-sm inline-flex h-8 shrink-0 items-center rounded-[10px] px-2.5 transition-colors duration-150 active:scale-[0.97] [transition-property:background-color,color,transform]",
  on ? "bg-purple-400 text-white hover:bg-purple-500" : "bg-grey-50 text-grey-600 hover:bg-grey-100 hover:text-grey-900");

/** Multi-select chips (Remote / Hybrid / In office…), styled by `chip`. */
export function Toggles<T extends string>({ value, onChange, options }: { value: T[]; onChange: (v: T[]) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])} className={chip(on)}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** 32×18 switch. On is Purple/400, the accent used for "this week" and the Autopilot strip. */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn("relative h-[18px] w-8 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-45", checked ? "bg-purple-400" : "bg-grey-200")}>
      <span className={cn("absolute left-[2px] top-[2px] size-[14px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.2)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]", checked && "translate-x-[14px]")} />
    </button>
  );
}

/** A slider with the value written on the right, so you never have to guess where the thumb sits. */
export function Range({ value, onChange, min, max, step = 1, label, format }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; label: string; format: (v: number) => string }) {
  return (
    <div className="flex items-center gap-4">
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)}
        className="h-1 flex-1 cursor-pointer accent-[var(--color-purple-400)]" />
      <span className="ts-sm w-24 shrink-0 text-right tabular-nums text-grey-900">{format(value)}</span>
    </div>
  );
}

/** Section heading (Figma "How much Iris decides"): title, then one Grey/400 line. Nothing under it. */
export function Head({ title, lead, className }: { title: ReactNode; lead?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <h2 className="ts-md-bold text-grey-900">{title}</h2>
      {lead && <p className="ts-sm text-pretty text-grey-400">{lead}</p>}
    </div>
  );
}
/** A settings block: heading, then its content. `split` puts the heading in a left column, like the rows in Preferences.
 *  Blocks on one page are set apart by a hairline (`Blocks`), as on Decision & Limits. */
export function Section({ title, lead, children, className, split }: { title: string; lead?: ReactNode; children: ReactNode; className?: string; split?: boolean }) {
  return (
    <section className={cn(split ? "grid gap-x-10 gap-y-5 lg:grid-cols-[240px_minmax(0,1fr)]" : "flex flex-col gap-5", className)}>
      <Head title={title} lead={lead} />
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
    </section>
  );
}
export const Blocks = ({ children }: { children: ReactNode }) => <div className="flex flex-col gap-8 [&>*+*]:border-t [&>*+*]:border-grey-50 [&>*+*]:pt-8">{children}</div>;

/** The filled card behind everything that would otherwise need a border. r24, 24px. Grey/25 at rest, Purple/50 when it's the one in use. */
export const card = (on?: boolean) => cn("rounded-[24px] p-6 max-md:rounded-[20px] max-md:p-5", on ? "bg-purple-50" : "bg-grey-25");

/** The blue note: something worth knowing about what's on screen. */
export const Note = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn("ts-sm flex items-start gap-2 rounded-[10px] bg-sky-50 px-3 py-2.5 text-sky-700 [&_a]:underline [&_a]:decoration-sky-400 [&_a]:underline-offset-4 [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0", className)}><I.Bulb /><span>{children}</span></p>
);
/** Label and hint on the left (240px), control on the right. Stacks below md. The panel Detail row, scaled up for forms. */
export function Row({ label, hint, children, htmlFor }: { label: string; hint?: ReactNode; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="grid gap-2 md:grid-cols-[240px_minmax(0,1fr)] md:gap-8">
      <div className="flex flex-col gap-0.5 md:pt-2">
        <label htmlFor={htmlFor} className="ts-sm text-grey-900">{label}</label>
        {hint && <p className="ts-xs text-grey-400">{hint}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** The dark "Unsaved changes" bar. Same one on every page that edits a draft. */
export function SaveBar({ show, onSave, onDiscard, saving }: { show: boolean; onSave: () => void; onDiscard: () => void; saving?: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div role="region" aria-label="Unsaved changes"
          initial={{ y: 24, opacity: 0, x: "-50%" }} animate={{ y: 0, opacity: 1, x: "-50%" }} exit={{ y: 16, opacity: 0, x: "-50%", transition: { duration: 0.14 } }}
          transition={{ type: "spring", stiffness: 460, damping: 36 }}
          className="ts-sm fixed bottom-6 left-1/2 z-40 flex items-center gap-1.5 rounded-[14px] bg-grey-900 p-1.5 pl-4 text-white shadow-[0_12px_32px_rgba(0,0,0,0.28)] lg:left-[calc(50%+130px)]">
          <span className="mr-2 whitespace-nowrap">Unsaved changes</span>
          <button type="button" onClick={onDiscard} className="h-8 rounded-[10px] px-3 text-white/70 hover:bg-white/10 hover:text-white">Discard</button>
          <button type="button" onClick={onSave} disabled={saving} className="h-8 rounded-[10px] bg-white px-3 text-grey-900 hover:bg-white/90 disabled:opacity-60">Save</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Label above the control, for forms that read top to bottom (sign-up, onboarding, profile).
 *  Optional fields say so; a hint sits under the control until there's an error, which replaces it. */
export function Field({ label, htmlFor, hint, error, optional, children, className }:
  { label: string; htmlFor?: string; hint?: ReactNode; error?: string; optional?: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="ts-sm flex items-baseline gap-1.5 text-grey-900">{label}{optional && <span className="ts-xs text-grey-400">Optional</span>}</label>
      {children}
      <AnimatePresence initial={false} mode="wait">
        {error
          ? <motion.p key="e" role="alert" initial={{ opacity: 0, y: -2 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="ts-xs flex items-center gap-1 text-red-600"><I.Alert className="size-3.5" />{error}</motion.p>
          : hint ? <motion.p key="h" initial={false} className="ts-xs text-grey-400">{hint}</motion.p> : null}
      </AnimatePresence>
    </div>
  );
}

/** Pick one (Yes / No, 3 / 7 / 14 / 30 days): the same chips as `Toggles`, one on at a time. */
export function Segment<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} className={chip(value === o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
