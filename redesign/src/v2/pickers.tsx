// The richer Autopilot controls: a chip field with suggestions that forgives typos (job titles, locations),
// currency and amount in one bar, and a resume picker that shows the file it will send.
import { useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Resume } from "@/lib/api";
import { fileSize } from "@/lib/format";
import { cn } from "./ui";
import { FIELD } from "./form";
import { CURRENCIES, Flag, PdfIcon, suggest } from "./places";
import * as I from "./icons";

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

type Row = { value: string; custom: boolean; on: boolean };

/** The list under a picker: a small heading, the rows, an optional note. Shared by SuggestTags and SuggestInput. */
function SuggestList({ id, label, heading, rows, at, setActive, pick, icon, describe, note }: {
  id: string; label: string; heading: string; rows: Row[]; at: number; setActive: (i: number) => void; pick: (r: Row) => void;
  icon?: (v: string) => ReactNode; describe?: (v: string) => ReactNode; note?: ReactNode;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: -4, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }}
      transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
      className="absolute inset-x-0 top-[calc(100%+6px)] z-30 min-w-[260px] origin-top overflow-hidden rounded-[12px] border border-grey-100 bg-white p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.14)]">
      <p className="ts-xs px-2.5 pb-1 pt-1.5 text-grey-400">{heading}</p>
      <ul id={`${id}-list`} role="listbox" aria-label={label} aria-multiselectable className="max-h-[264px] overflow-y-auto">
        {rows.map((r, i) => (
          <li key={r.value + r.custom} id={`${id}-${i}`} role="option" aria-selected={r.on}
            onMouseDown={(e) => { e.preventDefault(); pick(r); }} onMouseMove={() => setActive(i)}
            className={cn("ts-sm flex h-9 cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 text-grey-900", i === at && "bg-grey-50", r.custom && i > 0 && "mt-1")}>
            {r.custom
              ? <><I.PlusIcon className="size-4 shrink-0 text-grey-400" /><span className="min-w-0 truncate">Use “{r.value}”</span><span className="ml-auto shrink-0 text-grey-400">as typed</span></>
              : <>{icon?.(r.value)}<span className="min-w-0 truncate">{r.value}</span>
                  <span className="ml-auto flex shrink-0 items-center gap-2">
                    {describe && <span className="text-grey-400">{describe(r.value)}</span>}
                    <span className={cn("grid size-4 place-items-center text-purple-400 transition-opacity duration-100", r.on ? "opacity-100" : "opacity-0")}><I.CheckFill className="size-4" /></span>
                  </span></>}
          </li>
        ))}
      </ul>
      {note && <p className="ts-xs mt-1 border-t border-grey-50 px-2.5 pb-1.5 pt-2 text-grey-400">{note}</p>}
    </motion.div>
  );
}

/** Rows for what's typed: the closest options (typos allowed), then "Use as typed" unless it's already there. */
function typedRows(q: string, options: string[], chosen: string[]) {
  const found = suggest(q, options, [], 7);
  const exact = found.find((f) => same(f.value, q));
  const typo = found.length > 0 && found.every((f) => f.typos > 0);
  const rows: Row[] = found.map((f) => ({ value: f.value, custom: false, on: chosen.some((v) => same(v, f.value)) }));
  if (!exact && !chosen.some((v) => same(v, q))) rows.push({ value: q, custom: true, on: false });
  return { rows, exact, typo };
}

/**
 * Chips with a suggestion list. Typing shows the closest options, typos included ("desinger" finds Designer),
 * and says "Did you mean" when the best match isn't what was typed. Enter takes the highlighted row; the last
 * row keeps exactly what was typed, so nothing is ever forced. Focused and empty, it lists what you've picked
 * first, then popular picks. Picking or unpicking only ticks the row: nothing moves while the list is open, so a
 * slip is one click to undo (Linear's label picker works this way). The order refreshes the next time it opens.
 */
export function SuggestTags({ value, onChange, label, placeholder, options, popular, icon, describe, note }: {
  value: string[]; onChange: (v: string[]) => void; label: string; placeholder?: string; options: string[]; popular: string[];
  icon?: (v: string) => ReactNode; describe?: (v: string) => ReactNode; note?: ReactNode;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [order, setOrder] = useState<string[]>([]);
  const q = text.trim();
  const has = (v: string) => value.some((x) => same(x, v));
  const snapshot = () => [...value, ...popular.filter((p) => !value.some((v) => same(v, p)))].slice(0, value.length + 6);
  const typed = q ? typedRows(q, options, value) : null;
  // Empty field: the order taken when it opened, plus anything added by typing since (shown first).
  const rows: Row[] = typed?.rows ?? [...value.filter((v) => !order.some((o) => same(o, v))), ...order].map((v) => ({ value: v, custom: false, on: has(v) }));
  const at = Math.min(active, rows.length - 1);
  const show = open && rows.length > 0;
  const heading = typed?.typo ? "Did you mean" : q ? "Suggestions" : value.length ? "Picked and popular" : "Popular";

  const pick = (r: Row) => {
    if (r.on) onChange(value.filter((x) => !same(x, r.value)));
    else onChange([...value, r.value]);
    if (q) { setText(""); setActive(0); }
    input.current?.focus();
  };
  const openList = () => { if (!open) { setOrder(snapshot()); setActive(0); } setOpen(true); };

  return (
    <div className="relative">
      <div onClick={() => input.current?.focus()}
        className={cn(FIELD, "flex min-h-[38px] cursor-text flex-wrap items-center gap-1.5 px-1.5 py-1.5 focus-within:border-purple-300 focus-within:ring-[3px] focus-within:ring-purple-50")}>
        {value.map((v) => (
          <span key={v} className="ts-sm inline-flex h-6 items-center gap-1.5 rounded-[6px] bg-grey-50 pl-2 pr-1 text-grey-900">
            {icon?.(v)}{v}
            <button type="button" aria-label={`Remove ${v}`} onClick={(e) => { e.stopPropagation(); onChange(value.filter((x) => x !== v)); }}
              className="grid size-4 place-items-center rounded-[4px] text-grey-400 hover:bg-grey-100 hover:text-grey-900"><I.Close className="size-3" /></button>
          </span>
        ))}
        <input ref={input} role="combobox" aria-label={label} aria-expanded={show} aria-controls={`${id}-list`} aria-autocomplete="list"
          aria-activedescendant={show ? `${id}-${at}` : undefined}
          value={text} placeholder={value.length ? "Add another" : placeholder}
          onChange={(e) => { setText(e.target.value); setActive(0); openList(); }}
          onFocus={openList}
          onBlur={() => { setOpen(false); if (typed?.exact && !has(typed.exact.value)) onChange([...value, typed.exact.value]); if (typed?.exact) setText(""); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); openList(); setActive((a) => Math.min(a + 1, rows.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            else if (e.key === "Enter") { e.preventDefault(); if (show && rows[at]) pick(rows[at]); else if (q && !has(q)) { onChange([...value, q]); setText(""); } }
            else if (e.key === "Escape") setOpen(false);
            else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
          }}
          className="h-6 min-w-[120px] flex-1 bg-transparent px-1.5 outline-none placeholder:text-grey-400" />
      </div>
      <AnimatePresence>
        {show && <SuggestList id={id} label={label} heading={heading} rows={rows} at={at} setActive={setActive} pick={pick} icon={icon} describe={describe} note={note} />}
      </AnimatePresence>
    </div>
  );
}

/** One value with the same suggestion list and spelling help (Find jobs: role and location). */
export function SuggestInput({ value, onChange, label, placeholder, options, popular, leading, icon, describe }: {
  value: string; onChange: (v: string) => void; label: string; placeholder?: string; options: string[]; popular: string[];
  leading?: ReactNode; icon?: (v: string) => ReactNode; describe?: (v: string) => ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const q = value.trim();
  const typed = q ? typedRows(q, options, []) : null;
  const exactAlready = !!typed?.exact;
  const rows: Row[] = typed ? (exactAlready ? [] : typed.rows.filter((r) => !r.custom)) : popular.slice(0, 6).map((v) => ({ value: v, custom: false, on: false }));
  const at = Math.min(active, rows.length - 1);
  const show = open && rows.length > 0;
  const pick = (r: Row) => { onChange(r.value); setOpen(false); };
  return (
    <div className="relative">
      <label className="relative block">
        {leading && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-grey-400 [&_svg]:size-4">{leading}</span>}
        <input role="combobox" aria-label={label} aria-expanded={show} aria-controls={`${id}-list`} aria-autocomplete="list"
          aria-activedescendant={show && at >= 0 ? `${id}-${at}` : undefined} value={value} placeholder={placeholder}
          onChange={(e) => { onChange(e.target.value); setActive(0); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && rows.length) { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, rows.length - 1)); }
            else if (e.key === "ArrowUp" && rows.length) { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            else if (e.key === "Enter" && show && rows[at]) { e.preventDefault(); pick(rows[at]); }
            else if (e.key === "Escape") setOpen(false);
          }}
          className={cn(FIELD, "h-[38px] pr-3", leading ? "pl-9" : "pl-3")} />
      </label>
      <AnimatePresence>
        {show && <SuggestList id={id} label={label} heading={typed?.typo ? "Did you mean" : q ? "Suggestions" : "Popular"} rows={rows} at={at} setActive={setActive} pick={pick} icon={icon} describe={describe} />}
      </AnimatePresence>
    </div>
  );
}

/** Currency (with its country's flag) and amount in one field, split by a full-height rule. */
export function MoneyInput({ currency, onCurrency, amount, onAmount, placeholder }: {
  currency: string; onCurrency: (c: string) => void; amount: number | null; onAmount: (n: number | null) => void; placeholder?: string;
}) {
  const c = CURRENCIES.find((x) => x.code === currency) ?? CURRENCIES[0];
  return (
    <div className={cn(FIELD, "flex h-[38px] items-stretch overflow-hidden focus-within:border-purple-300 focus-within:ring-[3px] focus-within:ring-purple-50")}>
      <label className="relative flex shrink-0 cursor-pointer items-center gap-2 pl-3 pr-2.5 transition-colors hover:bg-grey-25">
        <Flag code={c.flag} />
        <span className="text-grey-900">{c.code}</span>
        <I.Down className="size-4 text-grey-500" />
        <select aria-label="Currency" value={c.code} onChange={(e) => onCurrency(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0">
          {CURRENCIES.map((x) => <option key={x.code} value={x.code}>{x.code} · {x.name} ({x.country})</option>)}
        </select>
      </label>
      <span aria-hidden className="w-px shrink-0 bg-grey-100" />
      <input inputMode="numeric" aria-label="Minimum salary" value={amount ? amount.toLocaleString() : ""} placeholder={placeholder}
        onChange={(e) => onAmount(e.target.value.replace(/\D/g, "") ? +e.target.value.replace(/\D/g, "") : null)}
        className="min-w-0 flex-1 bg-transparent px-3 tabular-nums outline-none placeholder:text-grey-400" />
    </div>
  );
}

/** A resume dropdown with the PDF icon in front and the file it will send underneath. */
export function ResumeSelect({ value, onChange, resumes }: { value: string | null; onChange: (id: string | null) => void; resumes: Resume[] | undefined }) {
  const active = resumes?.find((r) => r.isActive) ?? resumes?.[0];
  const chosen = (value && resumes?.find((r) => r.id === value)) || active;
  const name = (r: Resume) => r.displayName ?? r.fileName;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="relative block">
        <PdfIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
        <select aria-label="Resume to send" value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}
          className={cn(FIELD, "h-[42px] cursor-pointer appearance-none pl-11 pr-9")}>
          <option value="">{active ? `${name(active)} (active)` : "Your active resume"}</option>
          {resumes?.filter((r) => r !== active).map((r) => <option key={r.id} value={r.id}>{name(r)}</option>)}
        </select>
        <I.Down className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-grey-500" />
      </span>
      {chosen && <p className="ts-xs flex items-center gap-1.5 pl-0.5 text-grey-400"><I.CheckCircle className="size-3.5 text-green-600" />{chosen.fileName} · {fileSize(chosen.fileSize)}</p>}
    </div>
  );
}
