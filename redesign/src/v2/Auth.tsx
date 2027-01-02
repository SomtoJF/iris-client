// Sign up and log in for the Suggested build. Split layout: the form on the left on white, and on wide
// screens a Grey/25 panel on the right with the landing page's purple light and a slice of the product
// (this morning's run and a reply landing), so the promise is visible while you type.
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { TextMorph } from "torph/react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate, useOutlet } from "react-router";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { homeFor, useMe } from "@/lib/session";
import { APP_STATUS, cn, MAIL, Pill } from "./ui";
import { Field, Input } from "./form";
import { Card, CardHead, DARK, Light, Mono, OUTLINE, useLoop, Wordmark } from "./Landing";
import * as I from "./icons";

// ---------- Layout

const RUN = [
  { title: "Product Designer", company: "Raycast", state: "applied" },
  { title: "Product Designer, Payments", company: "Wise", state: "applied" },
  { title: "Senior UX Designer", company: "Moniepoint", state: "processing" },
] as const;

const REPLY_CARDS = [
  { company: "Stripe", subject: "Next step: chat with our design manager", kind: "interview" as const },
  { company: "Paystack", subject: "Your offer from Paystack", kind: "offer" as const },
  { company: "GitHub", subject: "Quick question about your application", kind: "reply" as const },
];

/** The right panel keeps working while you type: rows finish applying one by one, and replies arrive. */
function Showcase() {
  const signup = useLocation().pathname === "/signup";
  const reduce = useReducedMotion();
  const [k, setK] = useState(2);
  const [reply, setReply] = useState(0);
  useLoop(() => { setK((x) => (x >= RUN.length + 1 ? 0 : x + 1)); if (k === RUN.length) setReply((r) => r + 1); }, 1800, !reduce);
  const done = Math.min(k, RUN.length);
  const rc = REPLY_CARDS[reply % REPLY_CARDS.length];
  return (
    <aside className="relative m-3 hidden flex-col justify-between overflow-hidden rounded-[24px] bg-grey-25 p-10 ring-1 ring-grey-50 lg:flex">
      <Light />
      {/* the words swap with a short crossfade when you switch between log in and sign up (multi-line, so no torph here) */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={signup ? "s" : "l"} initial={{ opacity: 0, y: 6, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -4, filter: "blur(4px)", transition: { duration: 0.15 } }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="relative max-w-[420px]">
          <h2 className="text-balance font-[family-name:var(--font-title)] text-[32px] font-semibold leading-[38px] tracking-[-0.03em] text-grey-900">
            {signup ? "Set it up once. Iris applies every morning." : "Your applications kept going while you were away."}
          </h2>
          <p className="ts-md mt-3 font-normal tracking-[-0.01em] text-grey-500">
            {signup ? "Matches you approve, sent with a cover letter written for the role, and every reply sorted for you." : "Log in to see what was sent, what came back, and what needs you."}
          </p>
        </motion.div>
      </AnimatePresence>
      <div className="relative ml-auto flex w-full max-w-[400px] flex-col gap-3">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
          <Card>
            <CardHead icon={<I.Sparkles className="!text-purple-400" />} right={<span className="ts-xs tabular-nums text-grey-400"><TextMorph>{`${done} of ${RUN.length}`}</TextMorph></span>}>This morning's matches</CardHead>
            <ul className="px-1.5 pb-1.5 pt-2">
              {RUN.map((r, i) => { const st = i < k ? "applied" : i === k ? "processing" : "queued", s = APP_STATUS[st]; return (
                <li key={r.company} className={cn("flex h-11 items-center gap-2.5 rounded-[10px] px-1.5 transition-colors duration-300", st === "processing" && "bg-grey-25")}>
                  <Mono name={r.company} size={24} /><span className="ts-sm min-w-0 flex-1 truncate text-grey-900">{r.title}</span>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span key={st} initial={{ opacity: 0, scale: 0.9, y: 4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: -4 }} transition={{ duration: 0.22 }}><Pill tone={s.tone} icon={s.icon}>{s.label}</Pill></motion.span>
                  </AnimatePresence>
                </li>
              ); })}
            </ul>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="-ml-10 mr-10">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={reply} initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.2 } }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
              <Card className="p-3 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.16)]">
                <div className="flex items-center gap-2"><Mono name={rc.company} size={20} /><span className="ts-sm flex-1 text-grey-900">{rc.company}</span><span className="ts-xs text-grey-400">just now</span></div>
                <div className="ts-sm mt-2 text-grey-900">{rc.subject}</div>
                <div className="mt-2"><Pill tone={MAIL[rc.kind].tone} icon={MAIL[rc.kind].icon}>{MAIL[rc.kind].label}</Pill></div>
              </Card>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </aside>
  );
}

/** Keeps the page it was mounted with, so the leaving form doesn't swap to the new one mid-fade. */
function Frozen() { const o = useOutlet(); const [kept] = useState(o); return kept; }

export function AuthLayout() {
  const { data } = useMe();
  const path = useLocation().pathname;
  if (data) return <Navigate to={homeFor(data)} replace />;
  return (
    <div className="v2 grid min-h-svh bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex min-h-svh flex-col px-5 sm:px-10">
        <header className="flex h-16 items-center"><Link to="/" aria-label="Iris home"><Wordmark /></Link></header>
        <main className="flex flex-1 items-center justify-center py-10">
          {/* log in ⇄ sign up crossfade; the panel on the right stays put and morphs its words */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={path} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="w-full max-w-[380px]">
              <Frozen />
            </motion.div>
          </AnimatePresence>
        </main>
        <footer className="ts-xs flex h-14 items-center gap-4 text-grey-400">
          <span>© 2026 Iris</span><Link to="/privacy" className="hover:text-grey-900">Privacy</Link><Link to="/terms" className="hover:text-grey-900">Terms</Link>
        </footer>
      </div>
      <Showcase />
    </div>
  );
}

// ---------- Pieces

function Title({ children, lead }: { children: ReactNode; lead: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="font-[family-name:var(--font-title)] text-[28px] font-semibold leading-[34px] tracking-[-0.03em] text-grey-900">{children}</h1>
      <p className="ts-sm mt-1.5 font-normal text-grey-500">{lead}</p>
    </div>
  );
}

function Password({ value, onChange, error, autoComplete }: { value: string; onChange: (v: string) => void; error?: string; autoComplete: "new-password" | "current-password" }) {
  const [show, setShow] = useState(false);
  const fresh = autoComplete === "new-password";
  const ok = value.length >= 8 && value.length <= 20;
  return (
    <Field label="Password" htmlFor="password" error={error}
      hint={fresh ? <span className={cn("flex items-center gap-1 transition-colors", ok && "text-green-600")}>{ok && <I.CheckFill className="size-3.5" />}8 to 20 characters</span> : undefined}>
      <div className="relative">
        <Input id="password" type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} aria-invalid={!!error} className="pr-10" />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-[8px] text-grey-400 hover:bg-grey-50 hover:text-grey-900 [&_svg]:size-4">
          {show ? <I.EyeClose /> : <I.Eye />}
        </button>
      </div>
    </Field>
  );
}

/** The label morphs into its busy wording (torph) and a spinner slides in, so the button never blinks. */
function Submit({ busy, label, busyLabel, arrow }: { busy: boolean; label: string; busyLabel: string; arrow?: boolean }) {
  return (
    <button type="submit" disabled={busy} className={cn(DARK, "mt-2 w-full disabled:opacity-80")}>
      <AnimatePresence initial={false}>
        {busy && <motion.span initial={{ width: 0, opacity: 0 }} animate={{ width: 16, opacity: 1 }} exit={{ width: 0, opacity: 0 }} className="inline-flex overflow-hidden"><I.Loading className="animate-spin" /></motion.span>}
      </AnimatePresence>
      <TextMorph>{busy ? busyLabel : label}</TextMorph>
      {arrow && !busy && <I.ArrowRight />}
    </button>
  );
}

/** Sign up or log in with Google. A new account keeps the name and email Google has, ready to edit in onboarding. */
function GoogleButton({ intent }: { intent: "signup" | "login" }) {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    try {
      await api.google(intent);
      nav(homeFor(await qc.fetchQuery({ queryKey: ["me"], queryFn: api.me, staleTime: 0 })), { replace: true });
    } catch { toast.error("Couldn't reach Google. Try again."); setBusy(false); }
  }
  return (
    <>
      <button type="button" onClick={go} disabled={busy} className={cn(OUTLINE, "w-full")}>
        {busy ? <I.Loading className="animate-spin" /> : <img src="/logos/google.svg" alt="" className="size-4" />}Continue with Google
      </button>
      <Or className="my-5" />
    </>
  );
}
const Or = ({ className }: { className?: string }) => <div className={cn("ts-xs flex items-center gap-3 text-grey-400", className)}><span className="h-px flex-1 bg-grey-50" />or<span className="h-px flex-1 bg-grey-50" /></div>;

/** One click into a fully set-up sample account. Mock environment only. */
function DemoButton() {
  const nav = useNavigate();
  return (
    <>
      <Or className="my-6" />
      <button type="button" onClick={() => nav("/demo")} className={cn(OUTLINE, "group h-auto w-full justify-start gap-3 p-2.5 text-left")}>
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-green-600 text-[14px] font-medium text-white">A</span>
        <span className="min-w-0 flex-1"><span className="ts-sm block text-grey-900">Look around with sample data</span><span className="ts-xs block text-grey-400">Ada Okafor's account, no password needed</span></span>
        <I.ArrowRight className="text-grey-400 transition-transform group-hover:translate-x-0.5" />
      </button>
    </>
  );
}

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const passOk = (v: string) => v.length >= 8 && v.length <= 20;
const LinkText = ({ to, children }: { to: string; children: ReactNode }) =>
  <Link to={to} className="text-grey-900 underline decoration-grey-300 underline-offset-4 hover:decoration-grey-900">{children}</Link>;

// ---------- Pages

export function Login() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!emailOk(email)) errs.email = "Enter a valid email.";
    if (!passOk(password)) errs.password = "Passwords are 8 to 20 characters.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await api.login({ email, password });
      const me = await qc.fetchQuery({ queryKey: ["me"], queryFn: api.me });
      nav(homeFor(me), { replace: true });
    } catch (err) {
      toast.error(err instanceof ApiError && err.status === 401 ? "That email and password don't match." : "Couldn't log in. Try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <Title lead="Log in to see where your applications are.">Welcome back</Title>
      <GoogleButton intent="login" />
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Email" htmlFor="email" error={errors.email}>
          <Input id="email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setErrors(({ email: _, ...rest }) => rest); }} autoComplete="email" aria-invalid={!!errors.email} autoFocus />
        </Field>
        <Password value={password} onChange={(v) => { setPassword(v); setErrors(({ password: _, ...rest }) => rest); }} error={errors.password} autoComplete="current-password" />
        <Submit busy={busy} label="Log in" busyLabel="Logging in" />
      </form>
      <DemoButton />
      <p className="ts-sm mt-8 font-normal text-grey-500">New to Iris? <LinkText to="/signup">Create an account</LinkText></p>
    </>
  );
}

export function Signup() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [f, setF] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => { setF((s) => ({ ...s, [k]: v })); setErrors(({ [k]: _, ...rest }) => rest); };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!f.firstName.trim()) errs.firstName = "Required.";
    if (!f.lastName.trim()) errs.lastName = "Required.";
    if (!emailOk(f.email)) errs.email = "Enter a valid email.";
    if (!passOk(f.password)) errs.password = "Use 8 to 20 characters.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await api.signup(f);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't create your account.");
      setBusy(false);
      return;
    }
    // Sign straight in, so setup starts now instead of at another log-in screen.
    try {
      await api.login({ email: f.email, password: f.password });
      const me = await qc.fetchQuery({ queryKey: ["me"], queryFn: api.me });
      nav(homeFor(me), { replace: true });
    } catch {
      toast("Account created. Log in to continue.");
      nav("/login");
    }
  }

  return (
    <>
      <Title lead="Two minutes of setup, then Iris does the applying.">Create your account</Title>
      <GoogleButton intent="signup" />
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" htmlFor="fn" error={errors.firstName}><Input id="fn" value={f.firstName} onChange={(e) => set("firstName")(e.target.value)} autoComplete="given-name" aria-invalid={!!errors.firstName} autoFocus /></Field>
          <Field label="Last name" htmlFor="ln" error={errors.lastName}><Input id="ln" value={f.lastName} onChange={(e) => set("lastName")(e.target.value)} autoComplete="family-name" aria-invalid={!!errors.lastName} /></Field>
        </div>
        <Field label="Email" htmlFor="email" error={errors.email}><Input id="email" type="email" value={f.email} onChange={(e) => set("email")(e.target.value)} autoComplete="email" aria-invalid={!!errors.email} /></Field>
        <Password value={f.password} onChange={set("password")} error={errors.password} autoComplete="new-password" />
        <Submit busy={busy} label="Create account" busyLabel="Creating your account" arrow />
        <p className="ts-xs text-grey-400">By creating an account you agree to the <LinkText to="/terms">Terms</LinkText> and <LinkText to="/privacy">Privacy Policy</LinkText>.</p>
      </form>
      <DemoButton />
      <p className="ts-sm mt-8 font-normal text-grey-500">Already have an account? <LinkText to="/login">Log in</LinkText></p>
    </>
  );
}
