// Help putting an answer into words. Under any answer box: reword what's there (Improve, Shorter, More formal), or
// answer two or three plain questions and let Iris join them up. It only uses what you wrote; when something is
// missing it says so instead of making it up. Nothing changes until you press Use this.
import { useMutation } from "@tanstack/react-query";
import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Btn, cn } from "./ui";
import { Input, Textarea } from "./form";
import * as I from "./icons";

const STYLES = [["clearer", "Improve"], ["shorter", "Shorter"], ["formal", "More formal"]] as const;
/** The small questions behind a big one. Short factual questions (notice period, yes or no) don't need any. */
export function prompts(q: string): string[] | null {
  if (/why|motivat|interest|excite/i.test(q)) return ["What do you like about the company or the work?", "What have you done that's close to it?", "What would you want to do there?"];
  if (/describe|tell us|example|experience|project|shipped|built|challenge|proud|time when/i.test(q)) return ["What was the situation?", "What did you do?", "What changed because of it?"];
  return null;
}
const box = { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0, transition: { duration: 0.12 } }, transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] as const } };

export function AnswerBox({ id, question, value, onChange, placeholder = "Your answer", className, label, action }: {
  id?: string; question: string; value: string; onChange: (v: string) => void; placeholder?: string; className?: string; label?: string;
  /** The form's own button, first in the row under the box. */ action?: ReactNode;
}) {
  const [draft, setDraft] = useState<{ answer: string; tip: string | null; same: boolean } | null>(null);
  const [points, setPoints] = useState<string[] | null>(null);
  const [undo, setUndo] = useState<string | null>(null);
  const latest = useRef(0);
  const qs = prompts(question);
  const improve = useMutation({
    mutationFn: async (b: { style: (typeof STYLES)[number][0]; points?: string[] }) => {
      const n = ++latest.current, r = await api.improveAnswer({ question, answer: b.points ? undefined : value, ...b });
      return { ...r, n };
    },
    onSuccess: (r) => { if (r.n === latest.current) setDraft({ answer: r.answer, tip: r.tip, same: r.answer.trim() === value.trim() }); },
    onError: () => toast.error("Couldn't rewrite that. Try again."),
  });
  // A suggestion for text that has since changed is out of date.
  const type = (v: string) => { latest.current++; setDraft(null); setUndo(null); onChange(v); };
  const use = () => { if (!draft) return; setUndo(value); onChange(draft.answer); setDraft(null); setPoints(null); };
  const busy = improve.isPending ? improve.variables : null;
  const words = value.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Textarea id={id} aria-label={label} value={value} onChange={(e) => type(e.target.value)} placeholder={placeholder} className={className} />
      {(action || words > 2 || qs) && (
        <div className="flex flex-wrap items-center gap-1">
          {action}
          {words > 2 && STYLES.map(([style, text], i) => (
            <Btn key={style} variant={i ? "ghost" : "quiet"} disabled={!!busy} onClick={() => improve.mutate({ style })}>
              {i === 0 && (busy && !busy.points ? <I.Loading className="animate-spin" /> : <I.Sparkles />)}{text}
            </Btn>
          ))}
          {qs && !points && <Btn variant={words > 2 ? "ghost" : "quiet"} onClick={() => { setDraft(null); setPoints(qs.map(() => "")); }}>{words <= 2 && <I.Bulb />}Help me answer</Btn>}
          {undo !== null && <Btn variant="ghost" onClick={() => { onChange(undo); setUndo(null); }}><I.Undo />Undo</Btn>}
        </div>
      )}
      <AnimatePresence initial={false}>
        {points && qs && (
          <motion.div key="ask" {...box} className="overflow-hidden">
            <div className="flex flex-col gap-3 rounded-[12px] bg-grey-25 p-3">
              {qs.map((q, i) => (
                <label key={q} className="ts-sm flex flex-col gap-1.5 text-grey-900">{q}
                  <Input autoFocus={i === 0} value={points[i]} onChange={(e) => setPoints(points.map((p, k) => (k === i ? e.target.value : p)))} placeholder="Rough notes are fine" />
                </label>
              ))}
              <div className="flex gap-2">
                <Btn variant="dark" disabled={!!busy || !points.some((p) => p.trim())} onClick={() => improve.mutate({ style: "clearer", points })}>{busy?.points && <I.Loading className="animate-spin" />}Write it</Btn>
                <Btn variant="ghost" onClick={() => setPoints(null)}>Cancel</Btn>
              </div>
            </div>
          </motion.div>
        )}
        {draft && (
          <motion.div key="draft" {...box} className="overflow-hidden" aria-live="polite">
            <div className={cn("flex flex-col gap-3 rounded-[12px] p-3", draft.same ? "bg-grey-25" : "bg-purple-50")}>
              <p className="ts-sm whitespace-pre-wrap text-grey-900">{draft.same ? "This already reads well. Nothing to change." : draft.answer}</p>
              {draft.tip && <p className="ts-sm flex gap-2 text-grey-600"><I.Bulb className="mt-0.5 size-4 shrink-0" />{draft.tip}</p>}
              <div className="flex gap-2">
                {!draft.same && <Btn variant="dark" onClick={use}>Use this</Btn>}
                <Btn variant="ghost" onClick={() => setDraft(null)}>{draft.same ? "Close" : "Keep mine"}</Btn>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
