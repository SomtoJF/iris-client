// One tooltip for the whole app. Any element with data-tip="Label" (and optionally data-tip-kbd="Esc")
// gets it on hover or keyboard focus. The first one waits a moment so passing the mouse over a toolbar
// doesn't flash labels; once one is showing, moving to the next icon shows its label at once, with no
// animation (Linear and macOS work the same way). Replaces the browser's slow title tooltips.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const DELAY = 500;   // before the first tooltip
const WARM = 400;    // after one hides, the next shows instantly within this window

type Tip = { text: string; kbd?: string; x: number; y: number; below: boolean; instant: boolean };

export function TooltipLayer() {
  const [tip, setTip] = useState<Tip | null>(null);
  const timer = useRef<number>(0);
  const warmUntil = useRef(0);
  const current = useRef<Element | null>(null);
  const visible = useRef(false);

  useEffect(() => {
    const place = (el: Element, instant: boolean) => {
      const r = el.getBoundingClientRect();
      const below = r.top < 48;
      visible.current = true;
      setTip({ text: el.getAttribute("data-tip")!, kbd: el.getAttribute("data-tip-kbd") ?? undefined, x: r.left + r.width / 2, y: below ? r.bottom + 6 : r.top - 6, below, instant });
    };
    const show = (el: Element) => {
      if (current.current === el) return;
      current.current = el;
      window.clearTimeout(timer.current);
      if (visible.current || Date.now() < warmUntil.current) place(el, true);
      else timer.current = window.setTimeout(() => current.current === el && place(el, false), DELAY);
    };
    const hide = () => {
      window.clearTimeout(timer.current);
      current.current = null;
      if (visible.current) warmUntil.current = Date.now() + WARM;
      visible.current = false;
      setTip(null);
    };
    const over = (e: Event) => {
      const el = (e.target as Element).closest?.("[data-tip]");
      if (el) show(el); else if (current.current) hide();
    };
    const focus = (e: FocusEvent) => {
      const el = (e.target as Element).closest?.("[data-tip]");
      if (el && (e.target as Element).matches(":focus-visible")) show(el);
    };
    const leaveDoc = (e: PointerEvent) => { if (!e.relatedTarget) hide(); };
    document.addEventListener("pointerover", over);
    document.addEventListener("pointerout", leaveDoc);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", hide);
    document.addEventListener("pointerdown", hide, true);
    window.addEventListener("scroll", hide, true);
    return () => {
      document.removeEventListener("pointerover", over); document.removeEventListener("pointerout", leaveDoc);
      document.removeEventListener("focusin", focus); document.removeEventListener("focusout", hide);
      document.removeEventListener("pointerdown", hide, true); window.removeEventListener("scroll", hide, true);
    };
  }, []);

  if (!tip) return null;
  return createPortal(
    <div role="tooltip" style={{ left: tip.x, top: tip.y, transform: `translate(-50%, ${tip.below ? "0" : "-100%"})` }}
      className={"v2-layer ts-xs pointer-events-none fixed z-[100] flex items-center gap-1.5 whitespace-nowrap rounded-[8px] bg-grey-900 px-2 py-1 text-white shadow-[0_4px_12px_rgba(0,0,0,0.18)] " + (tip.instant ? "" : "animate-[tip-in_120ms_cubic-bezier(0.23,1,0.32,1)]")}>
      {tip.text}
      {tip.kbd && <kbd className="rounded-[4px] bg-white/15 px-1 font-sans text-[10px] leading-4 text-white/80">{tip.kbd}</kbd>}
    </div>,
    document.body,
  );
}
