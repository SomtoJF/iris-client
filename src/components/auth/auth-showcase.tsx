import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Alert, CheckCircle, CircleDotDashed, Sparkles } from "@/components/redesign/icons";
import { APP_STATUS } from "@/components/redesign/status";
import { Logo, Pill } from "@/components/redesign/ui";
import { cn } from "@/lib/utils";

const MATCHES = [
  { title: "Product Designer", company: "Raycast" },
  { title: "Product Designer, Payments", company: "Wise" },
  { title: "Senior UX Designer", company: "Moniepoint" },
];

const REPLIES = [
  { company: "Stripe", subject: "Next step: chat with our design manager", label: "Scheduled", tone: "purple", icon: <CircleDotDashed /> },
  { company: "Paystack", subject: "Your offer from Paystack", label: "Offer", tone: "green", icon: <CheckCircle /> },
  { company: "GitHub", subject: "Quick question about your application", label: "Needs attention", tone: "orange", icon: <Alert /> },
] as const;

const LIGHT_BEAMS = [
  { left: "52%", width: 90, color: "var(--color-purple-200)", opacity: 0.7, delay: 0 },
  { left: "62%", width: 160, color: "var(--color-purple-300)", opacity: 0.45, delay: 1.2 },
  { left: "74%", width: 70, color: "var(--color-purple-100)", opacity: 0.9, delay: 0.6 },
  { left: "83%", width: 120, color: "var(--color-purple-400)", opacity: 0.25, delay: 1.8 },
];

function PurpleLight({ reduced }: { reduced: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[760px] overflow-hidden [mask-image:linear-gradient(to_bottom,black_40%,transparent)]">
      {LIGHT_BEAMS.map(({ left, width, color, opacity, delay }) => (
        <motion.span
          key={left}
          className="absolute -top-40 h-[900px] rounded-full blur-[48px]"
          style={{ left, width, background: `linear-gradient(to bottom, transparent, ${color} 35%, transparent 85%)`, rotate: 28 }}
          initial={false}
          animate={reduced ? { opacity } : { opacity: [opacity * 0.7, opacity, opacity * 0.7] }}
          transition={reduced ? { duration: 0 } : { duration: 7, repeat: Infinity, ease: "easeInOut", delay }}
        />
      ))}
    </div>
  );
}

function ShowcaseCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-[16px] border border-grey-100 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]", className)}>
      {children}
    </div>
  );
}

function MatchesCard({ applied, reduced }: { applied: number; reduced: boolean }) {
  return (
    <ShowcaseCard>
      <div className="ts-sm flex items-center gap-2 px-3 pt-3 text-grey-900">
        <Sparkles className="size-4 text-purple-400" />
        <span className="flex-1">This morning’s matches</span>
        <span className="ts-xs tabular-nums text-grey-400">{Math.min(applied, MATCHES.length)} of {MATCHES.length}</span>
      </div>
      <ul className="px-1.5 pb-1.5 pt-2">
        {MATCHES.map(({ title, company }, index) => {
          const status = index < applied ? "applied" : index === applied ? "processing" : "queued";
          const { label, tone, icon } = APP_STATUS[status];
          return (
            <li key={company} className={cn("flex h-11 items-center gap-2.5 rounded-[10px] px-1.5 motion-safe:transition-colors motion-safe:duration-300", status === "processing" && "bg-grey-25")}>
              <Logo name={company} size={24} />
              <span className="ts-sm min-w-0 flex-1 truncate text-grey-900">{title}</span>
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={status}
                  initial={reduced ? false : { opacity: 0, scale: 0.9, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, scale: 0.9, y: -4 }}
                  transition={{ duration: reduced ? 0 : 0.22 }}
                >
                  <Pill tone={tone} icon={icon} className="motion-reduce:[&_svg]:animate-none">{label}</Pill>
                </motion.span>
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </ShowcaseCard>
  );
}

function ReplyCard({ replyIndex, reduced }: { replyIndex: number; reduced: boolean }) {
  const { company, subject, tone, icon, label } = REPLIES[replyIndex % REPLIES.length];
  return (
    <div className="relative -ml-10 mr-10">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={replyIndex}
          initial={reduced ? false : { opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? undefined : { opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.2 } }}
          transition={{ duration: reduced ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <ShowcaseCard className="p-3 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.16)]">
            <div className="flex items-center gap-2">
              <Logo name={company} size={20} />
              <span className="ts-sm flex-1 text-grey-900">{company}</span>
              <span className="ts-xs text-grey-400">just now</span>
            </div>
            <div className="ts-sm mt-2 text-grey-900">{subject}</div>
            <div className="mt-2"><Pill tone={tone} icon={icon}>{label}</Pill></div>
          </ShowcaseCard>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function AuthShowcase({ signup }: { signup: boolean }) {
  const reduced = useReducedMotion() === true;
  const [step, setStep] = useState(2);

  useEffect(() => {
    if (reduced) return;
    const timer = window.setInterval(() => setStep((current) => current + 1), 1800);
    return () => window.clearInterval(timer);
  }, [reduced]);

  const cycleLength = MATCHES.length + 2;
  const applied = step % cycleLength;
  const replyIndex = Math.floor((step + 1) / cycleLength);

  return (
    <aside className="relative m-3 hidden flex-col justify-between gap-10 overflow-hidden rounded-[24px] bg-grey-25 p-10 ring-1 ring-grey-50 lg:flex">
      <PurpleLight reduced={reduced} />
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          key={String(signup)}
          initial={reduced ? false : { opacity: 0, y: 6, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={reduced ? undefined : { opacity: 0, y: -4, filter: "blur(4px)", transition: { duration: 0.15 } }}
          transition={{ duration: reduced ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative max-w-[420px]"
        >
          <h2 className="text-balance font-title text-[32px]/[38px] font-semibold tracking-[-0.03em] text-grey-900">
            {signup ? "Set it up once. Iris applies every morning." : "Your applications kept going while you were away."}
          </h2>
          <p className="ts-md mt-3 font-normal tracking-[-0.01em] text-grey-500">
            {signup ? "Matches you approve, sent with a cover letter written for the role, and every reply sorted for you." : "Log in to see what was sent, what came back, and what needs you."}
          </p>
        </motion.div>
      </AnimatePresence>
      <motion.div
        aria-hidden
        initial={reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.5, delay: reduced ? 0 : 0.15, ease: [0.22, 1, 0.36, 1] }}
        className="relative ml-auto flex w-full max-w-[400px] flex-col gap-3"
      >
        <MatchesCard applied={applied} reduced={reduced} />
        <ReplyCard replyIndex={replyIndex} reduced={reduced} />
      </motion.div>
    </aside>
  );
}
