// The dropdown used everywhere in place of a native <select>. Rows are an optional icon, a label and a tick.
// Lists over ten options get a search row, and the list shrinks to fit what's found. Keyboard: arrows, Home/End, Enter, Escape, or type to jump.
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/ui";
import { Popup, ROW, RowIcon, Tick } from "./popup";
import * as I from "./icons";

export type Option = { value: string; label: string; icon?: ReactNode; /** Shown on the closed button in place of the label. */ short?: string; /** Extra words search should match. */ keywords?: string };
export const FIELD = "ts-sm w-full rounded-[10px] border border-grey-100 bg-white text-grey-900 outline-none transition-[border-color,box-shadow] placeholder:text-grey-400 hover:border-grey-200 focus:border-purple-300 focus:ring-[3px] focus:ring-purple-50 disabled:opacity-50 aria-[invalid=true]:border-red-300 aria-[invalid=true]:focus:ring-red-50";
const LOOK = {
  field: cn(FIELD, "h-[38px] px-3"),
  /** Toolbar buttons (Sort, Filter): 38px, hugs its label. */
  tool: "ts-sm h-[38px] rounded-[10px] border border-grey-100 bg-white px-3 text-grey-600 outline-none transition-colors hover:bg-grey-25 focus-visible:border-purple-300",
  small: "ts-sm h-8 rounded-[10px] border border-grey-100 bg-white px-2.5 text-grey-900 outline-none transition-colors hover:bg-grey-25 focus-visible:border-purple-300",
  /** Inside another field's border (the currency in MoneyInput). */
  inset: "ts-sm h-full bg-transparent pl-3 pr-2.5 text-grey-900 outline-none transition-colors hover:bg-grey-25 focus-visible:bg-grey-25",
};
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function Select({ value, onChange, options, placeholder = "Choose…", icon, look = "field", align, id, label, disabled, invalid }: {
  value: string; onChange: (v: string) => void; options: Option[]; placeholder?: string; icon?: ReactNode; look?: keyof typeof LOOK;
  align?: "start" | "end"; id?: string; label?: string; disabled?: boolean; invalid?: boolean;
}) {
  const uid = useId();
  const trigger = useRef<HTMLButtonElement>(null), search = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const typed = useRef({ text: "", at: 0 });
  const searchable = options.length > 10;
  const chosen = options.find((o) => o.value === value);
  const rows = q.trim() ? options.filter((o) => fold(`${o.label} ${o.keywords ?? ""}`).includes(fold(q.trim()))) : options;
  const at = Math.min(active, rows.length - 1);

  const show = () => { if (disabled) return; setQ(""); setActive(Math.max(0, options.findIndex((o) => o.value === value))); setOpen(true); };
  const hide = (refocus = false) => { setOpen(false); if (refocus) trigger.current?.focus({ preventScroll: true }); };
  const pick = (v: string) => { hide(true); if (v !== value) onChange(v); };
  useEffect(() => { if (open && searchable) search.current?.focus({ preventScroll: true }); }, [open, searchable]);
  useEffect(() => { if (open) list.current?.querySelector(`[data-i="${at}"]`)?.scrollIntoView({ block: "nearest" }); }, [open, at]);

  const keys = (e: KeyboardEvent) => {
    const go = (i: number) => { e.preventDefault(); setActive(Math.max(0, Math.min(rows.length - 1, i))); };
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); e.stopPropagation(); show(); }
      return;
    }
    e.stopPropagation(); // Escape closes the list, not the dialog or panel around it.
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home" && !searchable) go(0);
    else if (e.key === "End" && !searchable) go(rows.length - 1);
    else if (e.key === "Enter" || (e.key === " " && !searchable)) { e.preventDefault(); if (rows[at]) pick(rows[at].value); }
    else if (e.key === "Escape") { e.preventDefault(); hide(true); }
    else if (e.key === "Tab") hide(true);
    else if (!searchable && e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
      const t = typed.current, now = Date.now();
      t.text = now - t.at > 600 ? e.key : t.text + e.key; t.at = now;
      const i = rows.findIndex((o) => fold(o.label).startsWith(fold(t.text))); if (i >= 0) go(i);
    }
  };
  const combo = { role: "combobox", "aria-haspopup": "listbox" as const, "aria-expanded": open, "aria-controls": `${uid}-list`, "aria-activedescendant": open && rows[at] ? `${uid}-${at}` : undefined };

  return (
    <>
      <button ref={trigger} type="button" id={id} aria-label={label ? `${label}: ${chosen?.label ?? placeholder}` : undefined} aria-invalid={invalid || undefined} disabled={disabled}
        {...combo} onClick={(e) => { e.stopPropagation(); open ? hide() : show(); }} onKeyDown={keys}
        className={cn("cursor-pointer items-center gap-2 text-left disabled:cursor-default", look === "field" ? "flex min-w-0" : "inline-flex shrink-0", LOOK[look])}>
        {(icon ?? chosen?.icon) && <RowIcon>{icon ?? chosen?.icon}</RowIcon>}
        <span className={cn("min-w-0 flex-1 truncate", !chosen && "text-grey-400")}>{chosen?.short ?? chosen?.label ?? placeholder}</span>
        <I.Down className="size-4 shrink-0" />
      </button>
      <Popup open={open} anchor={trigger} onClose={() => hide()} align={align} keepFocus={!searchable}>
        {searchable && (
          <label className="mb-1 flex h-8 shrink-0 items-center gap-2 px-2 text-grey-400 group-data-[up]/layer:order-last group-data-[up]/layer:mb-0 group-data-[up]/layer:mt-1">
            <I.Search className="size-4 shrink-0" />
            <input ref={search} {...combo} aria-label="Search" placeholder="Search" value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} onKeyDown={keys}
              className="ts-sm min-w-0 flex-1 bg-transparent text-grey-900 outline-none placeholder:text-grey-400" />
          </label>
        )}
        <div ref={list} id={`${uid}-list`} role="listbox" aria-label={label} className="flex min-h-0 flex-col overflow-y-auto">
          {rows.map((o, i) => (
            <div key={o.value} id={`${uid}-${i}`} data-i={i} role="option" aria-selected={o.value === value} onPointerMove={() => i !== at && setActive(i)} onClick={() => pick(o.value)}
              className={cn(ROW, "cursor-pointer text-grey-900", i === at && "bg-grey-50")}>
              {o.icon && <RowIcon>{o.icon}</RowIcon>}
              <span className="min-w-0 flex-1 truncate">{o.label}</span>
              {o.value === value && <Tick />}
            </div>
          ))}
          {!rows.length && <div className={cn(ROW, "text-grey-400")}>No matches</div>}
        </div>
      </Popup>
    </>
  );
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** Day, month and year, in place of the browser's date picker. Reports "YYYY-MM-DD" once all three make a real date, "" until then. */
export function DateInput({ id, value, onChange, invalid }: { id?: string; value: string; onChange: (v: string) => void; invalid?: boolean }) {
  const parse = (v: string) => { const [y = "", m = "", d = ""] = v.slice(0, 10).split("-"); return { d: d.replace(/^0/, ""), m, y }; };
  const [p, setP] = useState(() => parse(value));
  const sent = useRef(value);
  useEffect(() => { if (value !== sent.current) { sent.current = value; setP(parse(value)); } }, [value]);
  const set = (patch: Partial<typeof p>) => {
    const n = { ...p, ...patch }; setP(n);
    const days = n.m && n.y.length === 4 ? new Date(+n.y, +n.m, 0).getDate() : 0;
    const iso = +n.d >= 1 && +n.d <= days ? `${n.y}-${n.m}-${n.d.padStart(2, "0")}` : "";
    if (iso !== sent.current) { sent.current = iso; onChange(iso); }
  };
  const num = (s: string, n: number) => s.replace(/\D/g, "").slice(0, n);
  return (
    <div className="grid grid-cols-[56px_minmax(0,1fr)_72px] gap-2">
      <input id={id} aria-label="Day" inputMode="numeric" autoComplete="bday-day" placeholder="Day" value={p.d} onChange={(e) => set({ d: num(e.target.value, 2) })} aria-invalid={invalid || undefined} className={cn(FIELD, "h-[38px] px-3")} />
      <MonthSelect value={p.m} onChange={(m) => set({ m })} invalid={invalid} />
      <input aria-label="Year" inputMode="numeric" autoComplete="bday-year" placeholder="Year" value={p.y} onChange={(e) => set({ y: num(e.target.value, 4) })} aria-invalid={invalid || undefined} className={cn(FIELD, "h-[38px] px-3")} />
    </div>
  );
}
const MONTH_OPTIONS = MONTHS.map((label, i) => ({ value: String(i + 1).padStart(2, "0"), label }));
const MonthSelect = (p: { value: string; onChange: (v: string) => void; invalid?: boolean }) => <Select {...p} label="Month" placeholder="Month" options={MONTH_OPTIONS} />;
