// The one dialog: centred over a dark page, r24. Landscape by default (`nav` gives it a grey column on the left with
// the choices, like a settings window); on a phone the column becomes a row on top. Focus stays inside, Escape and a
// click on the dark area close it, and focus goes back to the button that opened it.
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn, IconBtn } from "./ui";
import * as I from "./icons";

type Props = { onClose: () => void; label: string; children: ReactNode; className?: string };

function Dialog({ onClose, label, children, className }: Props) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  // Read while rendering, before a field inside takes the focus.
  const opener = useRef(document.activeElement as HTMLElement | null);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const back = opener.current;
    if (!box.current?.contains(document.activeElement)) box.current?.focus({ preventScroll: true });
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") close.current(); };
    const was = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("keydown", esc); document.documentElement.style.overflow = was; back?.focus?.({ preventScroll: true }); };
  }, []);
  const loop = (e: KeyboardEvent) => {
    if (e.key !== "Tab" || !box.current) return;
    const all = [...box.current.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input:not(:disabled),textarea:not(:disabled),[tabindex='0']")].filter((x) => x.offsetParent);
    const first = all[0], last = all[all.length - 1], now = document.activeElement;
    if (e.shiftKey ? now === first || now === box.current : now === last) { e.preventDefault(); (e.shiftKey ? last : first)?.focus(); }
  };
  return (
    // React events bubble through portals; a click in here shouldn't reach the page behind.
    <div className="v2 fixed inset-0 z-50 grid place-items-center !bg-transparent p-4" onClick={(e) => e.stopPropagation()}>
      <motion.div aria-hidden className="absolute inset-0 bg-black/50" onClick={onClose}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.18 }} />
      <motion.div ref={box} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onKeyDown={loop}
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: reduce ? 1 : 0.98, transition: { duration: 0.12 } }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
        className={cn("relative flex max-h-[calc(100svh-32px)] w-full max-w-[920px] flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_24px_64px_-12px_rgba(0,0,0,0.35)] outline-none", className)}>
        {children}
      </motion.div>
    </div>
  );
}
export function Modal({ open, ...p }: Props & { open: boolean }) {
  return createPortal(<AnimatePresence>{open && <Dialog {...p} />}</AnimatePresence>, document.body);
}
export const CloseBtn = ({ onClose }: { onClose: () => void }) => <IconBtn label="Close" kbd="Esc" onClick={onClose} className="size-8 shrink-0 [&_svg]:size-5"><I.Close /></IconBtn>;

/** The grey column: a title, then the choices. */
export function ModalNav<T extends string>({ title, value, onChange, items }: { title: string; value: T; onChange: (v: T) => void; items: { value: T; label: string; icon: ReactNode }[] }) {
  return (
    <nav aria-label={title} className="flex shrink-0 flex-col gap-3 bg-grey-25 p-3 sm:w-[228px]">
      <h2 className="ts-md-bold px-2.5 pt-2 text-grey-900 sm:pt-2.5">{title}</h2>
      <div className="flex gap-1 sm:flex-col">
        {items.map((x) => (
          <button key={x.value} type="button" aria-current={value === x.value || undefined} onClick={() => onChange(x.value)}
            className={cn("ts-sm flex h-8 min-w-0 items-center gap-2 rounded-[10px] px-2.5 text-left transition-colors [&_svg]:size-4 [&_svg]:shrink-0", value === x.value ? "bg-grey-50 text-grey-900" : "text-grey-600 hover:bg-grey-50/60 hover:text-grey-900")}>
            {x.icon}<span className="truncate">{x.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
