// The richer Autopilot controls: a chip field with suggestions that forgives typos (job titles, locations),
// currency and amount in one bar, and a resume picker.
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import type { Resume } from "@/lib/api";
import { cn } from "./ui";
import { FIELD, Select } from "./select";
import { Popup, ROW, RowIcon } from "./popup";
import { CURRENCIES, Flag, suggest } from "./places";
import * as I from "./icons";

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

type Row = { value: string; custom: boolean; on: boolean };

/** The list under a picker, on the shared floating layer. Shared by SuggestTags and SuggestInput.
 *  Rows already picked go grey with an × on the right; clicking one takes it off again. */
function SuggestList({ open, anchor, onClose, id, label, rows, at, setActive, pick, icon }: {
  open: boolean; anchor: RefObject<HTMLElement | null>; onClose: () => void; id: string; label: string; rows: Row[]; at: number; setActive: (i: number) => void; pick: (r: Row) => void;
  icon?: (v: string) => ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => { if (open) list.current?.children[at]?.scrollIntoView({ block: "nearest" }); }, [open, at]);
  return (
    <Popup open={open} anchor={anchor} onClose={onClose} keepFocus>
      <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} aria-multiselectable className="flex min-h-0 flex-col overflow-y-auto">
        {rows.map((r, i) => (
          <li key={r.value + r.custom} id={`${id}-${i}`} role="option" aria-selected={r.on} onClick={() => pick(r)} onPointerMove={() => i !== at && setActive(i)}
            className={cn(ROW, "cursor-pointer", r.on ? "text-grey-400" : "text-grey-900", i === at && "bg-grey-50")}>
            {r.custom ? <RowIcon><I.PlusIcon /></RowIcon> : icon && <RowIcon className={cn(r.on && "opacity-50")}>{icon(r.value)}</RowIcon>}
            <span className="min-w-0 flex-1 truncate">{r.custom ? `Use “${r.value}”` : r.value}</span>
            {r.on && <RowIcon><I.Close /></RowIcon>}
          </li>
        ))}
      </ul>
    </Popup>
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
 * Enter takes the highlighted row; the last
 * row keeps exactly what was typed, so nothing is ever forced. Focused and empty, it lists what you've picked
 * first, then popular picks. Picking or unpicking only greys the row: nothing moves while the list is open, so a
 * slip is one click to undo (Linear's label picker works this way). The order refreshes the next time it opens.
 */
export function SuggestTags({ id: fieldId, value, onChange, label, placeholder, options, popular, icon, only, invalid }: {
  id?: string; invalid?: boolean; /** Only what's in the list (countries): nothing else can be added, and the whole list shows before you type. */ only?: boolean;
  value: string[]; onChange: (v: string[]) => void; label: string; placeholder?: string; options: string[]; popular: string[];
  icon?: (v: string) => ReactNode;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [order, setOrder] = useState<string[]>([]);
  const q = text.trim();
  const has = (v: string) => value.some((x) => same(x, v));
  const snapshot = () => [...value, ...(only ? [...new Set([...popular, ...options])] : popular).filter((p) => !value.some((v) => same(v, p)))].slice(0, only ? undefined : value.length + 6);
  const found = q ? typedRows(q, options, value) : null;
  const typed = found && only ? { ...found, rows: found.rows.filter((r) => !r.custom) } : found;
  // Empty field: the order taken when it opened, plus anything added by typing since (shown first).
  const rows: Row[] = typed?.rows ?? [...value.filter((v) => !order.some((o) => same(o, v))), ...order].map((v) => ({ value: v, custom: false, on: has(v) }));
  const at = Math.min(active, rows.length - 1);
  const show = open && rows.length > 0;

  const pick = (r: Row) => {
    if (r.on) onChange(value.filter((x) => !same(x, r.value)));
    else onChange([...value, r.value]);
    if (q) { setText(""); setActive(0); }
    input.current?.focus();
  };
  const openList = () => { if (!open) { setOrder(snapshot()); setActive(q ? 0 : value.length); } /* start past what's picked, so Enter adds instead of removing */ setOpen(true); };

  return (
    <div className="relative">
      <div ref={field} aria-invalid={invalid || undefined} onClick={() => input.current?.focus()}
        className={cn(FIELD, "flex min-h-[38px] cursor-text flex-wrap items-center gap-1.5 px-1.5 py-1.5 focus-within:border-purple-300 focus-within:ring-[3px] focus-within:ring-purple-50")}>
        {value.map((v) => (
          <span key={v} className="ts-sm inline-flex h-6 items-center gap-1.5 rounded-[6px] bg-grey-50 pl-2 pr-1 text-grey-900">
            {icon?.(v)}{v}
            <button type="button" aria-label={`Remove ${v}`} onClick={(e) => { e.stopPropagation(); onChange(value.filter((x) => x !== v)); }}
              className="grid size-4 place-items-center rounded-[4px] text-grey-400 hover:bg-grey-100 hover:text-grey-900"><I.Close className="size-3" /></button>
          </span>
        ))}
        <input ref={input} id={fieldId} aria-invalid={invalid || undefined} role="combobox" aria-label={label} aria-expanded={show} aria-controls={`${id}-list`} aria-autocomplete="list"
          aria-activedescendant={show ? `${id}-${at}` : undefined}
          value={text} placeholder={value.length ? "Add another" : placeholder}
          onChange={(e) => { setText(e.target.value); setActive(0); openList(); }}
          onFocus={openList}
          onBlur={() => { setOpen(false); if (typed?.exact && !has(typed.exact.value)) onChange([...value, typed.exact.value]); if (typed?.exact) setText(""); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); openList(); setActive((a) => Math.min(a + 1, rows.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            else if (e.key === "Enter") { e.preventDefault(); if (show && rows[at]) pick(rows[at]); else if (q && !only && !has(q)) { onChange([...value, q]); setText(""); } }
            else if (e.key === "Escape") setOpen(false);
            else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
          }}
          className="h-6 min-w-[120px] flex-1 bg-transparent px-1.5 outline-none placeholder:text-grey-400" />
      </div>
      <SuggestList open={show} anchor={field} onClose={() => setOpen(false)} id={id} label={label} rows={rows} at={at} setActive={setActive} pick={pick} icon={icon} />
    </div>
  );
}

/** One value with the same suggestion list and spelling help (Find jobs: role and location). */
export function SuggestInput({ value, onChange, label, placeholder, options, popular, leading, icon }: {
  value: string; onChange: (v: string) => void; label: string; placeholder?: string; options: string[]; popular: string[];
  leading?: ReactNode; icon?: (v: string) => ReactNode;
}) {
  const id = useId();
  const field = useRef<HTMLDivElement>(null);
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
    <div ref={field} className="relative">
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
      <SuggestList open={show} anchor={field} onClose={() => setOpen(false)} id={id} label={label} rows={rows} at={at} setActive={setActive} pick={pick} icon={icon} />
    </div>
  );
}

const CURRENCY_OPTIONS = CURRENCIES.map((x) => ({ value: x.code, label: x.code, icon: <Flag code={x.flag} />, keywords: `${x.name} ${x.country}` }));
/** Currency, lowest and highest in one bar. Either end can stay empty. Typed the wrong way round, they swap when you leave the field. */
export function SalaryRange({ id, currency, onCurrency, min, max, onChange }: {
  id?: string; currency: string; onCurrency: (c: string) => void; min: number | null; max: number | null; onChange: (min: number | null, max: number | null) => void;
}) {
  const c = CURRENCIES.find((x) => x.code === currency) ?? CURRENCIES[0];
  const num = (s: string) => { const d = s.replace(/\D/g, "").slice(0, 10); return d ? +d : null; };
  const input = "min-w-0 flex-1 bg-transparent px-3 tabular-nums outline-none placeholder:text-grey-400";
  return (
    <div onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget) && min != null && max != null && min > max) onChange(max, min); }}
      className={cn(FIELD, "flex h-[38px] items-stretch overflow-hidden focus-within:border-purple-300 focus-within:ring-[3px] focus-within:ring-purple-50")}>
      <Select look="inset" label="Currency" value={c.code} onChange={onCurrency} options={CURRENCY_OPTIONS} />
      <span aria-hidden className="w-px shrink-0 bg-grey-100" />
      <input id={id} inputMode="numeric" aria-label="Lowest yearly salary" value={min?.toLocaleString() ?? ""} placeholder="From" onChange={(e) => onChange(num(e.target.value), max)} className={input} />
      <span aria-hidden className="self-center text-grey-400">to</span>
      <input inputMode="numeric" aria-label="Highest yearly salary" value={max?.toLocaleString() ?? ""} placeholder="Any" onChange={(e) => onChange(min, num(e.target.value))} className={input} />
    </div>
  );
}
/** "USD 90,000 – 160,000", "from USD 90,000", "up to USD 160,000", or null when neither end is set. */
export const salaryText = (currency: string, min: number | null, max: number | null) =>
  min != null && max != null ? `${currency} ${min.toLocaleString()} – ${max.toLocaleString()}` : min != null ? `from ${currency} ${min.toLocaleString()}` : max != null ? `up to ${currency} ${max.toLocaleString()}` : null;

/** Which resume to send: "auto" (Iris picks the closest fit for each role) or one resume's id. */
export const AUTO = "auto";
export function ResumeSelect({ id, value, onChange, resumes }: { id?: string; value: string; onChange: (id: string) => void; resumes: Resume[] | undefined }) {
  return <Select id={id} label="Resume to send" placeholder="No resume yet" value={resumes?.length ? value : ""} disabled={!resumes?.length} onChange={onChange}
    options={[{ value: AUTO, label: "Pick automatically", icon: <I.Sparkles /> }, ...(resumes ?? []).map((r) => ({ value: r.id, label: r.displayName || r.fileName, icon: <I.Document3 /> }))]} />;
}
