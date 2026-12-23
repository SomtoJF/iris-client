// Charts for the Suggested build. Two shapes: paired horizontal bars (a strong bar and its light tint
// underneath, like "this week" over "average") and a line chart. Both share one dark tooltip that
// glides between whatever you hover, with values morphing in place (torph) instead of blinking.
import { AnimatePresence, motion } from "motion/react";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { TextMorph } from "torph/react";
import { Liveline } from "liveline";
import { cn } from "./ui";

const ease = [0.22, 1, 0.36, 1] as const;
const glide = { type: "spring", stiffness: 520, damping: 42, mass: 0.7 } as const;

/** 0, 2, 4… style ticks that cover `max`, about `count` of them. */
export function ticks(max: number, count = 5) {
  if (max <= 0) return [0, 1];
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  // Counts: never a step below 1, and skip 2.5 so ticks stay whole.
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw);
  const out: number[] = [];
  for (let v = 0; v <= max + step * 0.001; v += step) out.push(+v.toFixed(6));
  if (out[out.length - 1] < max) out.push(out[out.length - 1] + step);
  return out;
}
const fmtTick = (n: number) => (n >= 1000 ? `${+(n / 1000).toFixed(1)}K` : `${n}`);

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

// ---------- Tooltip

export type TipRow = { color: string; value: string | number; label: string };

/** Grey/900, r10, a swatch per row, the value in white and what it means in Grey/400. */
export function Tip({ rows, title }: { rows: TipRow[]; title?: ReactNode }) {
  return (
    <div className="pointer-events-none flex flex-col gap-1 whitespace-nowrap rounded-[10px] bg-grey-900 px-2.5 py-2 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.35)]">
      {title && <div className="ts-xs mb-0.5 text-grey-400"><TextMorph>{String(title)}</TextMorph></div>}
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: r.color }} />
          <span className="ts-sm font-medium tabular-nums text-white"><TextMorph>{String(r.value)}</TextMorph></span>
          <span className="ts-sm text-grey-400">{r.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Places a Tip over a point given in % of the plot. It flips sides near the edges so it never clips. */
function Floating({ x, y, show, children }: { x: number; y: number; show: boolean; children: ReactNode }) {
  const tx = x > 72 ? "calc(-100% + 18px)" : x < 18 ? "-18px" : "-50%";
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="absolute z-10" style={{ translateY: "calc(-100% - 12px)" }}
          initial={{ opacity: 0, scale: 0.96, left: `${x}%`, top: `${y}%`, x: tx }}
          animate={{ opacity: 1, scale: 1, left: `${x}%`, top: `${y}%`, x: tx }}
          exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.1 } }}
          transition={{ ...glide, opacity: { duration: 0.12 }, scale: { duration: 0.15 } }}>
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------- Paired horizontal bars

export type PairRow = { key: string; label: string; color: string; tint: string; a: number; b?: number };

/**
 * Each row: a 12px bar in `color` for `a` and, when given, a 12px bar in `tint` for `b` under it. Dashed
 * Grey/100 gridlines on round ticks, tick labels along the bottom. Hovering a row lifts it, dims the rest,
 * rings the end of its bar and shows both numbers.
 */
export function PairBars({ rows, aLabel, bLabel, labelWidth = 140, format = (n) => n.toLocaleString() }: {
  rows: PairRow[]; aLabel: string; bLabel?: string; labelWidth?: number; format?: (n: number) => string;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, ...rows.flatMap((r) => [r.a, r.b ?? 0]));
  const t = ticks(max, 5);
  const top = t[t.length - 1];
  const paired = rows.some((r) => r.b != null);
  const rowH = paired ? 48 : 32;
  const h = rows.find((r) => r.key === hover);
  const hi = rows.findIndex((r) => r.key === hover);

  return (
    <div className="grid" style={{ gridTemplateColumns: `${labelWidth}px minmax(0,1fr)` }} onMouseLeave={() => setHover(null)}>
      <div className="flex flex-col">
        {rows.map((r) => (
          <div key={r.key} style={{ height: rowH }} className={cn("ts-sm flex items-center truncate pr-3 transition-colors duration-200", hover && hover !== r.key ? "text-grey-300" : "text-grey-900")}>{r.label}</div>
        ))}
      </div>
      <div className="relative">
        {/* gridlines */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0" style={{ height: rows.length * rowH }}>
          {t.map((v) => <span key={v} className="absolute inset-y-0 border-l border-dashed border-grey-100" style={{ left: `${(v / top) * 100}%` }} />)}
        </div>
        {rows.map((r, i) => (
          <div key={r.key} style={{ height: rowH }} className="relative flex cursor-default flex-col justify-center gap-1.5" onMouseEnter={() => setHover(r.key)}
            role="img" aria-label={`${r.label}: ${format(r.a)} ${aLabel}${r.b != null && bLabel ? `, ${format(r.b)} ${bLabel}` : ""}`}>
            <motion.div className="h-3 origin-left rounded-[4px]" style={{ background: r.color, width: `${(r.a / top) * 100}%` }}
              initial={{ scaleX: 0 }} animate={{ scaleX: 1, opacity: hover && hover !== r.key ? 0.35 : 1 }}
              transition={{ scaleX: { duration: 0.3, ease, delay: i * 0.03 }, opacity: { duration: 0.2 } }} />
            {r.b != null && (
              <motion.div className="h-3 origin-left rounded-[4px]" style={{ background: r.tint, width: `${(r.b / top) * 100}%` }}
                initial={{ scaleX: 0 }} animate={{ scaleX: 1, opacity: hover && hover !== r.key ? 0.35 : 1 }}
                transition={{ scaleX: { duration: 0.3, ease, delay: 0.05 + i * 0.03 }, opacity: { duration: 0.2 } }} />
            )}
          </div>
        ))}
        {/* ring on the end of the hovered bar */}
        <AnimatePresence>
          {h && (
            <motion.span aria-hidden className="pointer-events-none absolute size-3 rounded-full border-2 bg-white"
              initial={{ opacity: 0, scale: 0.8, left: `${(h.a / top) * 100}%`, top: hi * rowH + rowH / 2 - (paired ? 9 : 0) }}
              animate={{ opacity: 1, scale: 1, left: `${(h.a / top) * 100}%`, top: hi * rowH + rowH / 2 - (paired ? 9 : 0) }}
              exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.08 } }} transition={{ ...glide, opacity: { duration: 0.1 }, scale: { duration: 0.12 } }}
              style={{ borderColor: h.color, translateX: "-50%", translateY: "-50%" }} />
          )}
        </AnimatePresence>
        <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height: rows.length * rowH }}>
          <Floating show={!!h} x={h ? (h.a / top) * 100 : 0} y={h ? ((hi * rowH + rowH / 2 - (paired ? 16 : 6)) / (rows.length * rowH)) * 100 : 0}>
            {h && <Tip rows={[{ color: h.color, value: format(h.a), label: aLabel }, ...(h.b != null && bLabel ? [{ color: h.tint, value: format(h.b), label: bLabel }] : [])]} />}
          </Floating>
        </div>
        {/* axis */}
        <div aria-hidden className="relative mt-2 h-5">
          {t.map((v, k) => (
            <span key={v} className={cn("ts-xs absolute tabular-nums text-grey-400", k === 0 ? "" : k === t.length - 1 ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: `${(v / top) * 100}%` }}>{fmtTick(v)}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- Line chart

export type Series = { key: string; label: string; color: string; values: number[]; fill?: boolean; dashed?: boolean };

/** Smooth path through points (monotone-ish cubic, so it never overshoots below zero). */
function smooth(pts: [number, number][]) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const mx = (x0 + x1) / 2;
    d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  return d;
}

/**
 * Lines on dashed Grey/50 gridlines. Hover anywhere: a dashed guide snaps to the nearest point, each line
 * gets a ringed dot, and the tooltip lists every series at that point. Arrow keys move it too.
 */
export function LineChart({ series, labels, tipTitle, height = 220, format = (n) => n.toLocaleString() }: {
  series: Series[]; labels: string[]; tipTitle?: (i: number) => string; height?: number; format?: (n: number) => string;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [i, setI] = useState<number | null>(null);
  const n = labels.length;
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const t = ticks(max, 4);
  const top = t[t.length - 1];
  const padY = 8;
  const x = (k: number) => (n < 2 ? w / 2 : (k / (n - 1)) * w);
  const y = (v: number) => padY + (1 - v / top) * (height - padY * 2);
  const paths = useMemo(() => series.map((s) => {
    const pts = s.values.map((v, k) => [x(k), y(v)] as [number, number]);
    const line = smooth(pts);
    return { ...s, line, area: `${line} L${x(n - 1)},${height} L${x(0)},${height} Z` };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [series, w, height, top, n]);
  const every = Math.ceil(n / Math.max(2, Math.floor(w / 64)));

  function pick(clientX: number) {
    const r = ref.current!.getBoundingClientRect();
    setI(Math.max(0, Math.min(n - 1, Math.round(((clientX - r.left) / r.width) * (n - 1)))));
  }

  return (
    <div className="grid grid-cols-[32px_minmax(0,1fr)] gap-x-2">
      <div aria-hidden className="relative" style={{ height }}>
        {t.map((v) => <span key={v} className="ts-xs absolute right-0 -translate-y-1/2 tabular-nums text-grey-400" style={{ top: y(v) }}>{fmtTick(v)}</span>)}
      </div>
      <div ref={ref} className="relative outline-none" style={{ height }} tabIndex={0}
        role="img" aria-label={series.map((s) => `${s.label}: ${s.values.join(", ")}`).join(". ")}
        onPointerMove={(e) => pick(e.clientX)} onPointerLeave={() => setI(null)} onBlur={() => setI(null)}
        onKeyDown={(e) => { if (e.key === "ArrowRight") setI((c) => Math.min(n - 1, (c ?? -1) + 1)); if (e.key === "ArrowLeft") setI((c) => Math.max(0, (c ?? n) - 1)); }}>
        {w > 0 && (
          <svg width={w} height={height} className="absolute inset-0 overflow-visible">
            <defs>
              {paths.filter((p) => p.fill).map((p) => (
                <linearGradient key={p.key} id={`fill-${p.key}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={p.color} stopOpacity="0.16" /><stop offset="100%" stopColor={p.color} stopOpacity="0" />
                </linearGradient>
              ))}
            </defs>
            {t.map((v) => <line key={v} x1={0} x2={w} y1={y(v)} y2={y(v)} stroke="var(--color-grey-50)" strokeDasharray={v === 0 ? undefined : "3 4"} />)}
            {paths.map((p, k) => (
              <g key={p.key}>
                {p.fill && <motion.path d={p.area} fill={`url(#fill-${p.key})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35, ease, delay: 0.2 }} />}
                <motion.path d={p.line} fill="none" stroke={p.color} strokeWidth={2} strokeLinecap="round" strokeDasharray={p.dashed ? "4 5" : undefined}
                  initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.55, ease, delay: k * 0.06 }} />
              </g>
            ))}
            {i != null && (
              <>
                <motion.line y1={0} y2={height} stroke="var(--color-grey-200)" strokeDasharray="3 4" initial={false} animate={{ x1: x(i), x2: x(i) }} transition={glide} />
                {paths.map((p) => (
                  <motion.circle key={p.key} r={4.5} fill="white" stroke={p.color} strokeWidth={2} initial={false} animate={{ cx: x(i), cy: y(p.values[i]) }} transition={glide} />
                ))}
              </>
            )}
          </svg>
        )}
        <Floating show={i != null && w > 0} x={i != null ? (x(i) / Math.max(1, w)) * 100 : 0} y={i != null ? (Math.min(...series.map((s) => y(s.values[i]))) / height) * 100 : 0}>
          {i != null && <Tip title={tipTitle?.(i) ?? labels[i]} rows={series.map((s) => ({ color: s.color, value: format(s.values[i]), label: s.label }))} />}
        </Floating>
      </div>
      <span />
      <div aria-hidden className="relative mt-2 h-5">
        {w > 0 && labels.map((l, k) => (k % every === 0 || k === n - 1) && (k === n - 1 || n - 1 - k >= every / 2) ? (
          <span key={k} className={cn("ts-xs absolute -translate-x-1/2 whitespace-nowrap tabular-nums transition-colors", i === k ? "text-grey-900" : "text-grey-400", k === 0 && "translate-x-0", k === n - 1 && "-translate-x-full")} style={{ left: x(k) }}>{l}</span>
        ) : null)}
      </div>
    </div>
  );
}

/** A small key: swatch and label per series. */
export function Legend({ items }: { items: { color: string; label: string; dashed?: boolean }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      {items.map((it) => (
        <span key={it.label} className="ts-xs flex items-center gap-1.5 text-grey-500">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: it.color }} />{it.label}
        </span>
      ))}
    </div>
  );
}

/** "Nov 2 – Nov 8": a week as its first and last day, month first. */
export function weekRange(start: Date) {
  const end = new Date(+start + 6 * 864e5);
  const f = (d: Date) => `${d.toLocaleDateString("en-US", { month: "short" })} ${d.getDate()}`;
  return `${f(start)} – ${f(end)}`;
}

// ---------- Weekly line on Liveline

/**
 * Liveline (canvas, monotone curves: they bend between weeks but never overshoot) for a weekly series.
 * Liveline is a live chart, so week i sits at now − (n−1−i) weeks and the visible window is `weeks` wide;
 * changing `weeks` zooms instead of redrawing. Its own text readout is pushed off-canvas and its series chips
 * hidden, so the hover card is the same dark Tip as every other chart, and the Legend stays ours.
 */
const PAD = { top: 16, bottom: 28, left: 4, right: 36 };
export function WeekLine({ series, starts, weeks, height = 240 }: {
  series: Series[]; starts: Date[]; weeks: number; height?: number;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null);
  const WEEK = 7 * 86400;
  const now = useMemo(() => Math.floor(Date.now() / 1000), []);
  const n = starts.length;
  const span = weeks * WEEK + WEEK * 0.4;
  const timeOf = (i: number) => now - (n - 1 - i) * WEEK;
  const indexOf = (t: number) => Math.max(0, Math.min(n - 1, Math.round(n - 1 - (now - t) / WEEK)));
  const short = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const live = series.map((s) => ({ id: s.key, label: s.label, color: s.color, value: s.values[n - 1] ?? 0, data: s.values.map((v, i) => ({ time: timeOf(i), value: v })) }));

  return (
    <div ref={ref} className="relative [&_button]:!hidden" style={{ height }}>
      <Liveline data={live[0]?.data ?? []} value={live[0]?.value ?? 0} series={live} theme="light"
        window={span} badge={false} pulse={false} momentum={false} lineWidth={2} paused
        tooltipY={-9999} tooltipOutline={false} formatValue={(v) => `${Math.round(v)}`} formatTime={(t) => short(starts[indexOf(t)])}
        padding={PAD}
        onHover={(p) => {
          if (!p) return setHover(null);
          // Snap the card to the week's own point: shift x by the time between the cursor and that week.
          const i = indexOf(p.time), pxPerSec = (w - PAD.left - PAD.right) / span;
          setHover({ i, x: p.x + (timeOf(i) - p.time) * pxPerSec, y: p.y });
        }} />
      <div className="pointer-events-none absolute inset-0">
        <Floating show={!!hover && w > 0} x={hover ? (hover.x / Math.max(1, w)) * 100 : 0} y={hover ? (hover.y / height) * 100 : 0}>
          {hover && <Tip title={weekRange(starts[hover.i])} rows={series.map((s) => ({ color: s.color, value: s.values[hover.i].toLocaleString(), label: s.label }))} />}
        </Floating>
      </div>
    </div>
  );
}

// ---------- Columns (Overview's weekly bars)

export type Column = { key: string; label: string; title: string; n: number; current?: boolean };

/**
 * Figma "Rectangle 5274": vertical r4 bars, inactive Grey/50, the current one Purple/400. Hovering a bar
 * darkens it, dims the rest, and shows the same dark Tip as the other charts, gliding from bar to bar.
 */
export function Columns({ cols, unit, height = 89, color = "var(--color-purple-400)" }: { cols: Column[]; unit: [string, string]; height?: number; color?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...cols.map((c) => c.n));
  const h = hover != null ? cols[hover] : null;
  const barH = (n: number) => 15 + (n / max) * (height - 15);
  return (
    <div className="flex flex-col gap-3 pt-3" onMouseLeave={() => setHover(null)}>
      <div className="relative flex items-end gap-1" style={{ height }} role="img" aria-label={cols.map((c) => `${c.title}: ${c.n}`).join(", ")}>
        {cols.map((c, i) => (
          <div key={c.key} className="flex h-full flex-1 cursor-default items-end" onMouseEnter={() => setHover(i)}>
            <motion.div className={cn("w-full origin-bottom rounded-[4px] transition-colors duration-150", c.current ? "" : hover === i ? "bg-grey-200" : "bg-grey-50")}
              style={{ height: barH(c.n), ...(c.current ? { background: color } : {}) }}
              initial={{ scaleY: 15 / barH(c.n) }} animate={{ scaleY: 1, opacity: hover != null && hover !== i ? 0.45 : 1 }}
              transition={{ scaleY: { duration: 0.3, ease, delay: i * 0.015 }, opacity: { duration: 0.2 } }} />
          </div>
        ))}
        <Floating show={!!h} x={hover != null ? ((hover + 0.5) / cols.length) * 100 : 0} y={h ? ((height - barH(h.n)) / height) * 100 : 0}>
          {h && <Tip title={h.title} rows={[{ color: h.current ? color : "var(--color-grey-300)", value: h.n, label: h.n === 1 ? unit[0] : unit[1] }]} />}
        </Floating>
      </div>
      <div className="flex gap-1">
        {cols.map((c, i) => <span key={c.key} className={cn("ts-xs flex-1 text-center tabular-nums transition-colors", c.current || hover === i ? "text-grey-900" : "text-grey-300")}>{c.label}</span>)}
      </div>
    </div>
  );
}
