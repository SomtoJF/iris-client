// The one floating layer behind every menu, dropdown and suggestion list. It renders on <body>, so a table or
// panel that scrolls can't clip it. It opens under its anchor, flips above when there's no room, stays 8px inside
// the window, scrolls when the list is long, and follows the anchor while the page scrolls. It hugs its rows: as tall as
// what's in it, and (without a width) as wide as its longest row, never narrower than the anchor.
// Look (Figma account menu): white, Grey/100 border, r16, 4px padding; rows 32px, r10, 8px sides, 8px gap.
import { useLayoutEffect, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/ui";

export const ROW = "ts-sm flex h-8 w-full shrink-0 items-center gap-2 rounded-[10px] px-2 text-left outline-none";
/** Icons take the row's text colour, so a red row has a red icon. */
export const RowIcon = ({ children, className }: { children: ReactNode; className?: string }) =>
  <span className={cn("grid h-4 min-w-4 shrink-0 place-items-center [&>svg]:size-4", className)}>{children}</span>;
export const Tick = () => <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;

type Place = { align?: "start" | "end"; side?: "top" | "bottom" };
type LayerProps = Place & {
  anchor: RefObject<HTMLElement | null>; onClose: () => void; children: ReactNode;
  /** A Tailwind width. Left out, the list hugs its longest row, from its anchor's width (never under `min`) up to 320px. */
  className?: string; min?: number; role?: string; layer?: RefObject<HTMLDivElement | null>; keepFocus?: boolean;
  /** Tallest it gets before it scrolls. */ cap?: number;
};
const GAP = 6, EDGE = 8;

function Layer({ anchor, onClose, children, className, min = 160, align = "start", side = "bottom", role, layer, keepFocus, cap = 320 }: LayerProps) {
  const own = useRef<HTMLDivElement>(null);
  const box = layer ?? own;
  const opened = useRef<{ w: number; up: boolean } | null>(null);
  const [at, setAt] = useState<{ style: CSSProperties; up: boolean; max: number } | null>(null);

  useLayoutEffect(() => {
    const place = () => {
      const a = anchor.current?.getBoundingClientRect(), el = box.current;
      if (!a || !el) return;
      // Measured once, on opening: searching a list shouldn't change its width or flip it to the other side.
      const natural = opened.current?.w ?? Math.min(el.offsetWidth, 320);
      const w = className ? el.offsetWidth : Math.max(min, a.width, natural);
      const below = innerHeight - a.bottom - GAP - EDGE, above = a.top - GAP - EDGE;
      const h = el.scrollHeight + 2;
      const fits = side === "top" ? above >= h || above > below : below < h && above > below;
      const was = opened.current?.up;
      const up = was === undefined ? fits : (was ? above : below) < Math.min(h, 120) ? fits : was;
      opened.current = { w: natural, up };
      const left = Math.max(EDGE, Math.min(align === "end" ? a.right - w : a.left, innerWidth - w - EDGE));
      setAt({ up, max: Math.max(120, up ? above : below),
        style: { left, width: className ? undefined : w, ...(up ? { bottom: innerHeight - a.top + GAP } : { top: a.bottom + GAP }) } });
    };
    place();
    // Checked every frame while open: the anchor can move without any scroll or resize event (content loading above
    // it, a side panel growing). It only re-renders when something actually moved.
    let was = "", raf = 0;
    const watch = () => {
      const a = anchor.current?.getBoundingClientRect();
      const now = a ? [a.x, a.y, a.width, a.height, innerWidth, innerHeight, box.current?.scrollHeight].join() : "";
      if (now !== was) { was = now; place(); }
      raf = requestAnimationFrame(watch);
    };
    raf = requestAnimationFrame(watch);
    return () => cancelAnimationFrame(raf);
  }, [anchor, box, align, side, min, className]);

  useEffect(() => {
    const off = (e: PointerEvent) => { const t = e.target as Node; if (!box.current?.contains(t) && !anchor.current?.contains(t)) onClose(); };
    document.addEventListener("pointerdown", off, true);
    return () => document.removeEventListener("pointerdown", off, true);
  }, [anchor, box, onClose]);

  return (
    // React events bubble through portals; stop them here so a click in a row's menu doesn't also open the row.
    <div className="v2 v2-layer fixed z-[90] bg-transparent" style={at?.style ?? { left: 0, top: 0, opacity: 0 }} /* not visibility: a hidden search box can't take focus */
      onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} onMouseDown={keepFocus ? (e) => e.preventDefault() : undefined}>
      <motion.div ref={box} role={role} data-up={at?.up || undefined}
        initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }}
        transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
        style={{ maxHeight: Math.min(at?.max ?? cap, cap), transformOrigin: `${at?.up ? "bottom" : "top"} ${align === "end" ? "right" : "left"}` }}
        className={cn("group/layer flex flex-col overflow-hidden rounded-[16px] border border-grey-100 bg-white p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.14)]", className)}>
        {children}
      </motion.div>
    </div>
  );
}

export function Popup({ open, ...p }: LayerProps & { open: boolean }) {
  return createPortal(<AnimatePresence>{open && <Layer {...p} />}</AnimatePresence>, document.body);
}
