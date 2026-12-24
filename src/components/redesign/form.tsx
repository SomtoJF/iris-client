import { useId, useState, type InputHTMLAttributes, type ReactNode, type ComponentProps, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import * as I from "./icons";

const FIELD = "ts-sm w-full rounded-[10px] border border-grey-100 bg-white text-grey-900 outline-none transition-[border-color,box-shadow] placeholder:text-grey-400 hover:border-grey-200 focus:border-purple-300 focus:ring-[3px] focus:ring-purple-50 disabled:opacity-50 aria-[invalid=true]:border-red-300 aria-[invalid=true]:focus:ring-red-50";

export function Input({ className, icon, ...p }: InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode }) {
  if (!icon) return <input {...p} className={cn(FIELD, "h-[38px] px-3", className)} />;
  return (
    <label className="relative block">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-grey-400 [&_svg]:size-4">{icon}</span>
      <input {...p} className={cn(FIELD, "h-[38px] pl-9 pr-3", className)} />
    </label>
  );
}
export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(FIELD, "min-h-24 resize-y px-3 py-2", className)} />;
}

export function NativeSelect({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={cn("relative block", className)}>
      <select {...props} className={cn(FIELD, "h-[38px] cursor-pointer appearance-none pl-3 pr-9")}>{children}</select>
      <I.Down className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-grey-500" />
    </span>
  );
}

export function TagInput({ id, value, onChange, placeholder, label }: {
  id?: string; value: string[]; onChange: (value: string[]) => void; placeholder?: string; label: string;
}) {
  const [text, setText] = useState("");

  function add() {
    const tag = text.trim().replace(/,$/, "").trim();
    if (tag && !value.includes(tag)) onChange([...value, tag]);
    setText("");
  }

  return (
    <div className={cn(FIELD, "flex min-h-[38px] flex-wrap items-center gap-1.5 px-1.5 py-1.5 focus-within:border-purple-300 focus-within:ring-[3px] focus-within:ring-purple-50")}>
      {value.map((tag) => (
        <span key={tag} className="ts-sm inline-flex min-h-6 max-w-full items-center gap-1 rounded-[6px] bg-grey-50 pl-2 pr-1 text-grey-900">
          <span className="wrap-anywhere">{tag}</span>
          <button type="button" aria-label={`Remove ${tag}`} onClick={() => onChange(value.filter((item) => item !== tag))}
            className="grid size-4 shrink-0 place-items-center rounded-[4px] text-grey-400 hover:bg-grey-100 hover:text-grey-900"><I.Close className="size-3" /></button>
        </span>
      ))}
      <input id={id} aria-label={label} value={text} placeholder={value.length ? "" : placeholder} onChange={(event) => setText(event.target.value)} onBlur={add}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Enter" || event.key === ",") {
            event.preventDefault();
            add();
          } else if (event.key === "Backspace" && !text && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        className="h-6 min-w-[120px] flex-1 bg-transparent px-1.5 outline-none placeholder:text-grey-400" />
    </div>
  );
}

type FormSelectProps = Pick<ComponentProps<typeof SelectTrigger>, "id" | "aria-label" | "aria-invalid"> & {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly (readonly [value: string, label: string])[];
  placeholder?: string;
  disabled?: boolean;
};

export function FormSelect({ value, onValueChange, options, placeholder, disabled, ...triggerProps }: FormSelectProps) {
  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger size="form" className="w-full min-w-0" {...triggerProps}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper" align="start" className="min-w-(--radix-select-trigger-width) max-w-(--radix-select-content-available-width)">
        <SelectGroup>
          {options.map(([option, label]) => <SelectItem key={option} value={option}>{label}</SelectItem>)}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

/** Multi-select pills. Off: Grey/100 border. On: Grey/50 fill and a check, like a selected tab. */
export function Toggles<T extends string>({ value, onChange, options }: { value: T[]; onChange: (v: T[]) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
            className={cn("ts-sm inline-flex h-8 items-center gap-1.5 rounded-[10px] border px-2.5 transition-colors [&_svg]:size-4",
              on ? "border-grey-200 bg-grey-50 text-grey-900" : "border-grey-100 bg-white text-grey-500 hover:bg-grey-25 hover:text-grey-900")}>
            {on && <I.CheckFill className="text-grey-900" />}{o.label}
          </button>
        );
      })}
    </div>
  );
}

/** 32×18 switch. On is Purple/400, the accent used for "this week" and the Autopilot strip. */
export function Switch({ checked, onChange, label, disabled, describedBy }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; describedBy?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} aria-describedby={describedBy} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn("relative h-[18px] w-8 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-45", checked ? "bg-purple-400" : "bg-grey-200")}>
      <span className={cn("absolute top-[2px] size-[14px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.2)] transition-[left] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]", checked ? "left-4" : "left-[2px]")} />
    </button>
  );
}

export function Range({ id, value, onChange, min, max, label, format }: {
  id?: string; value: number; onChange: (value: number) => void; min: number; max: number; label: string; format: (value: number) => string;
}) {
  return (
    <div className="flex items-center gap-4">
      <input id={id} type="range" aria-label={label} min={min} max={max} value={value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className="h-1 min-w-0 flex-1 cursor-pointer accent-[var(--color-purple-400)]" />
      <span className="ts-sm w-24 shrink-0 text-right tabular-nums text-grey-900">{format(value)}</span>
    </div>
  );
}

/** A settings block: bold title, one line of why, then rows. */
export function Section({ title, lead, children, className }: { title: string; lead?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1 border-b border-grey-50 pb-3">
        <h2 className="ts-md-bold text-grey-900">{title}</h2>
        {lead && <p className="ts-sm text-grey-500">{lead}</p>}
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}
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

export function SaveBar({ show, disabled, onSave, onDiscard }: { show: boolean; disabled?: boolean; onSave: () => void; onDiscard: () => void }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div role="region" aria-label="Unsaved changes"
          initial={{ y: 24, opacity: 0, x: "-50%" }} animate={{ y: 0, opacity: 1, x: "-50%" }}
          exit={{ y: 16, opacity: 0, x: "-50%", transition: { duration: 0.14 } }}
          transition={{ type: "spring", stiffness: 460, damping: 36 }}
          className="ts-sm fixed bottom-6 left-[calc(50%+var(--iris-sidebar-offset,0px))] z-40 flex items-center gap-1.5 rounded-[14px] bg-grey-900 p-1.5 pl-4 text-white shadow-[0_12px_32px_rgba(0,0,0,0.28)]">
          <span className="mr-2 whitespace-nowrap">Unsaved changes</span>
          <button type="button" onClick={onDiscard} disabled={disabled} className="h-8 rounded-[10px] px-3 text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-50">Discard</button>
          <button type="button" onClick={onSave} disabled={disabled} className="h-8 rounded-[10px] bg-white px-3 text-grey-900 hover:bg-white/90 disabled:opacity-50">Save</button>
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
    <div data-invalid={error ? true : undefined} className={cn("flex min-w-0 flex-col gap-1.5", className)}>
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

/** Two or three mutually exclusive options (Yes / No / Depends). Grey/50 track, the chosen one a white raised tile. */
export function Segment<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex self-start rounded-[10px] bg-grey-50 p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cn("ts-sm relative h-8 rounded-[8px] px-3 transition-colors duration-150", value === o.value ? "text-grey-900" : "text-grey-500 hover:text-grey-900")}>
          {value === o.value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-[8px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.03)]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
