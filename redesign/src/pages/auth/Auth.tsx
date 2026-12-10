import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff } from "@/ui/icons";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, Outlet, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { BuildPill } from "@/pages/marketing/sections";
import { FullScreenLoader, homeFor, useMe } from "@/lib/session";
import { Avatar, Button, Field, Input, Wordmark } from "@/ui";

export function AuthLayout() {
  const { data } = useMe();
  if (data) return <Navigate to={homeFor(data)} replace />;
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-20 items-center px-5 sm:px-8"><Link to="/" aria-label="Iris home"><Wordmark className="h-[22px]" /></Link></header>
      <main className="flex flex-1 items-start justify-center px-5 pb-20 pt-[8vh]"><div className="w-full max-w-[400px]"><Outlet /></div></main>
      <BuildPill />
    </div>
  );
}

function Password({ value, onChange, error, autoComplete }: { value: string; onChange: (v: string) => void; error?: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <Field label="Password" htmlFor="password" error={error} hint={autoComplete === "new-password" ? "8 to 20 characters." : undefined}>
      <div className="relative">
        <Input id="password" type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} aria-invalid={!!error} className="pr-10" />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-ink/40 hover:text-ink [&_svg]:size-4">
          {show ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </Field>
  );
}


// ---------- Demo sign-in (Iris Lab only): one click into a fully set-up account.
function useDemoLogin() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  async function go(to = "/dashboard") {
    setBusy(true);
    try {
      await api.demoLogin();
      qc.clear();
      await qc.fetchQuery({ queryKey: ["me"], queryFn: api.me });
      nav(to.startsWith("/") ? to : "/dashboard", { replace: true });
    } catch {
      toast.error("Couldn't reach the sample data. Is the dev server running?");
      setBusy(false);
    }
  }
  return { go, busy };
}

function DemoButton() {
  const demo = useDemoLogin();
  return (
    <>
      <div className="load [--d:3] my-6 flex items-center gap-3 text-[12.5px] text-ink/35"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
      <button type="button" onClick={() => demo.go()} disabled={demo.busy}
        className="load [--d:3] group flex w-full items-center gap-3 rounded-xl border border-line-2 bg-card p-3 text-left shadow-[var(--shadow-xs)] transition-colors hover:bg-sunk disabled:opacity-60">
        <Avatar text="A" className="size-8 rounded-lg text-[13px]" />
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-medium">Continue with the demo account</span>
          <span className="block text-[12.5px] text-ink/45">Ada Okafor · no password needed</span>
        </span>
        <ArrowRight className="size-4 text-ink/40 transition-transform group-hover:translate-x-0.5" />
      </button>
    </>
  );
}

/** /demo signs straight in. Bookmark it, or add ?to=/applications to land somewhere else. */
export function Demo() {
  const demo = useDemoLogin();
  const [params] = useSearchParams();
  const once = useRef(false);
  useEffect(() => { if (!once.current) { once.current = true; demo.go(params.get("to") ?? "/dashboard"); } }, [demo, params]);
  return <FullScreenLoader />;
}

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const passOk = (v: string) => v.length >= 8 && v.length <= 20;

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
    } finally { setBusy(false); }
  }

  return (
    <>
      <h1 className="load [--d:0] t-page text-center">Welcome back</h1>
      <p className="load [--d:1] mt-2 text-center text-[14px] text-ink/50">Log in to see where your applications are.</p>
      <form onSubmit={submit} noValidate className="load [--d:2] mt-9 grid gap-4">
        <Field label="Email" htmlFor="email" error={errors.email}>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={!!errors.email} autoFocus />
        </Field>
        <Password value={password} onChange={setPassword} error={errors.password} autoComplete="current-password" />
        <Button type="submit" size="lg" loading={busy} className="mt-2 w-full">Log in</Button>
      </form>
      <DemoButton />
      <p className="load [--d:3] mt-8 text-center text-[14px] text-ink/55">New to Iris? <Link to="/signup" className="text-ink underline decoration-ink/20 underline-offset-4 hover:decoration-ink">Create an account</Link></p>
    </>
  );
}

export function Signup() {
  const nav = useNavigate();
  const [f, setF] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));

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
      toast.success("Account created. Log in to continue.");
      nav("/login");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't create your account.");
    } finally { setBusy(false); }
  }

  return (
    <>
      <h1 className="load [--d:0] t-page text-center">Create your account</h1>
      <p className="load [--d:1] mt-2 text-center text-[14px] text-ink/50">Two minutes of setup, then Iris does the applying.</p>
      <form onSubmit={submit} noValidate className="load [--d:2] mt-9 grid gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" htmlFor="fn" error={errors.firstName}><Input id="fn" value={f.firstName} onChange={(e) => set("firstName")(e.target.value)} autoComplete="given-name" aria-invalid={!!errors.firstName} autoFocus /></Field>
          <Field label="Last name" htmlFor="ln" error={errors.lastName}><Input id="ln" value={f.lastName} onChange={(e) => set("lastName")(e.target.value)} autoComplete="family-name" aria-invalid={!!errors.lastName} /></Field>
        </div>
        <Field label="Email" htmlFor="email" error={errors.email}><Input id="email" type="email" value={f.email} onChange={(e) => set("email")(e.target.value)} autoComplete="email" aria-invalid={!!errors.email} /></Field>
        <Password value={f.password} onChange={set("password")} error={errors.password} autoComplete="new-password" />
        <Button type="submit" size="lg" loading={busy} className="mt-2 w-full">Create account</Button>
      </form>
      <p className="load [--d:3] mt-6 text-center text-[13px] leading-[1.5] text-ink/45">By creating an account you agree to the Terms of Use and Privacy Policy.</p>
      <DemoButton />
      <p className="load [--d:3] mt-6 text-center text-[14px] text-ink/55">Already have an account? <Link to="/login" className="text-ink underline decoration-ink/20 underline-offset-4 hover:decoration-ink">Log in</Link></p>
    </>
  );
}
