// Settings in the Section 2 language: page title + tabs, then settings sections (title, why, rows).
// Profile uses the v2 profile fields (profile-fields.tsx), the same ones onboarding uses.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { TextMorph } from "torph/react";
import { useInbox } from "@/pages/app/Inbox";
import { useRefreshInbox } from "./Inbox";
import { useHasPlan, useUpgrade } from "@/components/billing";
import { Outlet, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { normalise, validate, type Errors } from "@/components/profile-form";
import { PROFILE_SECTIONS, type ProfileSectionDef } from "./profile-fields";
import { useResumes } from "@/components/resumes";
import { PLANS, planName, useBilling, useChangePlan, type Interval } from "@/components/billing";
import { api, type Connections, type Profile, type Resume } from "@/lib/api";
import { useMe } from "@/lib/session";
import { ago, Btn, cn, EmptyState, IconBtn, Page, Pill, Shimmer, TableHead, Tabs } from "./ui";
import { Input, Row, Section, Switch } from "./form";
import { Menu, MenuItem } from "./ui";
import * as I from "./icons";

const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : "");
const TABS = [{ value: "application-profile", label: "Profile" }, { value: "resumes", label: "Resumes" }, { value: "connections", label: "Connections" }, { value: "billing", label: "Plan and billing" }, { value: "account", label: "Account" }];

export function SettingsLayout() {
  const nav = useNavigate();
  const tab = useLocation().pathname.split("/")[2] ?? "application-profile";
  return (
    <Page title="Settings" className="mx-auto w-full max-w-[1040px] pb-24">
      <Tabs value={tab} onChange={(v) => nav(`/settings/${v}`)} tabs={TABS} />
      <Outlet />
    </Page>
  );
}

// ---------- Profile
function ProfileSection({ s, base }: { s: ProfileSectionDef; base: Profile }) {
  const qc = useQueryClient();
  const [v, setV] = useState(base);
  const [e, setE] = useState<Errors>({});
  useEffect(() => setV(base), [base]);
  const dirty = JSON.stringify(v) !== JSON.stringify(base);
  const save = useMutation({
    mutationFn: () => api.patchProfile(Object.fromEntries(Object.entries(v).filter(([k]) => k !== "id"))),
    onSuccess: () => { toast(`${s.title} saved`); qc.invalidateQueries({ queryKey: ["profile"] }); },
  });
  return (
    <Section title={s.title} lead={s.lead}>
      <s.Body v={v} set={(p) => setV((c) => ({ ...c, ...p }))} e={e} />
      <div className={cn("flex justify-end gap-2 transition-opacity", dirty ? "opacity-100" : "pointer-events-none opacity-0")} aria-hidden={!dirty}>
        <Btn variant="outline" onClick={() => { setV(base); setE({}); }}>Discard</Btn>
        <Btn variant="dark" disabled={save.isPending} onClick={() => { const x = validate(v, s.fields); setE(x); if (!Object.keys(x).length) save.mutate(); }}>Save</Btn>
      </div>
    </Section>
  );
}
export function ProfileSettings() {
  const { data, isPending } = useQuery({ queryKey: ["profile"], queryFn: api.profile });
  const base = data ? normalise(data) : null;
  return (
    <div className="flex flex-col gap-10">
      {isPending || !base ? <div className="grid gap-4"><Shimmer className="h-8 w-40" /><Shimmer className="h-[38px]" /><Shimmer className="h-[38px]" /><Shimmer className="h-[38px]" /></div> : PROFILE_SECTIONS.map((s) => <ProfileSection key={s.id} s={s} base={base} />)}
    </div>
  );
}

// ---------- Resumes: the same table rows as Applications, a row menu for rename / default / delete.
const KB = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} KB`);
const RCOLS = "grid grid-cols-[minmax(0,1fr)_110px_120px_48px] items-center";
function ResumeRow({ r }: { r: Resume }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(r.displayName ?? r.fileName);
  const refresh = () => qc.invalidateQueries({ queryKey: ["resumes"] });
  const activate = useMutation({ mutationFn: () => api.activateResume(r.id), onSuccess: () => { refresh(); toast("Default resume updated"); } });
  const remove = useMutation({ mutationFn: () => api.deleteResume(r.id), onSuccess: () => { refresh(); toast("Resume deleted"); } });
  const rename = useMutation({ mutationFn: () => api.renameResume(r.id, name.trim()), onSuccess: () => { refresh(); setEditing(false); } });
  return (
    <div className={cn(RCOLS, "h-[64px] border-b border-grey-50 px-2")}>
      <div className="flex min-w-0 items-center gap-3 px-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-grey-50 text-grey-500 [&_svg]:size-[18px]"><I.Document3 /></span>
        {editing ? (
          <form className="flex min-w-0 flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) rename.mutate(); }}>
            <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-label="Resume name" onKeyDown={(e) => e.key === "Escape" && setEditing(false)} className="h-8" />
            <Btn type="submit" variant="dark">Save</Btn>
          </form>
        ) : (
          <div className="min-w-0">
            <div className="ts-sm flex items-center gap-2 text-grey-900"><span className="truncate">{r.displayName ?? r.fileName}</span>{r.isActive && <Pill tone="green">Default</Pill>}</div>
            <div className="ts-sm truncate text-grey-400">{r.fileName}</div>
          </div>
        )}
      </div>
      <span className="ts-sm px-3 tabular-nums text-grey-500">{KB(r.fileSize)}</span>
      <span className="ts-sm px-3 text-grey-400">{ago(r.createdAt)}</span>
      <Menu align="end" className="w-[200px]" trigger={({ toggle }) => <IconBtn label="More" onClick={toggle} className="size-8"><I.More /></IconBtn>}>
        {(close) => <>
          <MenuItem icon={<I.Document2 />} onClick={() => { close(); setEditing(true); }}>Rename</MenuItem>
          {!r.isActive && <MenuItem icon={<I.CheckCircle />} onClick={() => { close(); activate.mutate(); }}>Make default</MenuItem>}
          <MenuItem danger icon={<I.Delete2 />} onClick={() => { close(); remove.mutate(); }}>Delete</MenuItem>
        </>}
      </Menu>
    </div>
  );
}
export function ResumeSettings() {
  const qc = useQueryClient();
  const { data, isPending } = useResumes();
  const file = useRef<HTMLInputElement>(null);
  const upload = useMutation({ mutationFn: (f: File) => api.uploadResume(f, true), onSuccess: () => { toast("Resume added"); qc.invalidateQueries({ queryKey: ["resumes"] }); } });
  const take = (f?: File | null) => {
    if (!f) return;
    if (!/\.(pdf|docx?)$/i.test(f.name)) return toast.error("Use a PDF, DOC or DOCX file.");
    if (f.size > 2e6) return toast.error("That file is over 2 MB.");
    upload.mutate(f);
  };
  const add = <Btn variant="outline" size="md" disabled={upload.isPending} onClick={() => file.current?.click()}>{upload.isPending ? <I.Loading className="animate-spin" /> : <I.Add />}Upload resume</Btn>;
  return (
    <div className="flex flex-col gap-10">
    <Section title="Resumes" lead="Keep a few versions for different kinds of roles. Iris sends the default unless it's set to pick the best one below.">
      <input ref={file} type="file" hidden accept=".pdf,.doc,.docx" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
      {isPending ? <div className="grid gap-2"><Shimmer className="h-11" /><Shimmer className="h-[64px]" /></div>
        : !data?.length ? <EmptyState art="deliver" title="No resumes yet" body="Iris needs at least one to apply. PDF, DOC or DOCX, up to 2 MB." action={add} />
        : <>
          <div className="overflow-x-auto"><div className="min-w-[560px]">
            <TableHead className={RCOLS}><span className="px-3">Resume</span><span className="px-3">Size</span><span className="px-3">Added</span><span /></TableHead>
            {data.map((r) => <ResumeRow key={r.id} r={r} />)}
          </div></div>
          <div>{add}</div>
        </>}
    </Section>
    <ResumeRules many={(data?.length ?? 0) > 1} />
    </div>
  );
}

/** Not in the Figma: two rules for which resume goes out. Stored with Autopilot, but they apply to every application. */
function ResumeRules({ many }: { many: boolean }) {
  const qc = useQueryClient();
  const { data: a } = useQuery({ queryKey: ["autopilot"], queryFn: api.autopilot });
  const patch = useMutation({
    mutationFn: api.patchAutopilot,
    onMutate: (b) => qc.setQueryData(["autopilot"], (old: typeof a) => old && { ...old, ...b }),
    onSettled: () => { qc.invalidateQueries({ queryKey: ["autopilot"] }); qc.invalidateQueries({ queryKey: ["matches"] }); },
  });
  const rule = (label: string, hint: string, on: boolean, set: (v: boolean) => void, disabled?: boolean) => (
    <div className="flex items-start justify-between gap-6">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="ts-sm text-grey-900">{label}</span>
        <span className="ts-xs text-grey-400">{hint}</span>
      </div>
      <Switch checked={on} onChange={set} label={label} disabled={disabled} />
    </div>
  );
  return (
    <Section title="Picking a resume" lead="How Iris chooses what to send. Applies to Autopilot and to roles you add yourself.">
      {!a ? <Shimmer className="h-[96px]" /> : <>
        {rule("Pick the best resume for each role",
          many ? "Iris compares each posting with your resumes and sends the closest fit. You can still change it on any match."
            : "Upload a second resume to use this. With one, Iris always sends it.",
          a.pickBestResume && many, (v) => patch.mutate({ pickBestResume: v }), !many)}
        {rule("Don't apply if my resume doesn't fit the role",
          "When a role asks for experience none of your resumes show, Iris holds it in Matches and tells you what's missing, instead of sending it anyway.",
          a.skipOnResumeGap, (v) => patch.mutate({ skipOnResumeGap: v }))}
      </>}
    </Section>
  );
}

// ---------- Plan and billing
export function BillingSettings() {
  const qc = useQueryClient();
  const b = useBilling();
  const change = useChangePlan();
  const [interval, setIv] = useState<Interval>("month");
  const [confirm, setConfirm] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ["billing"] });
  const cancel = useMutation({ mutationFn: api.cancelPlan, onSuccess: () => { refresh(); setConfirm(false); toast("Cancelled. Nothing more will be charged."); } });
  const resume = useMutation({ mutationFn: api.resumePlan, onSuccess: () => { refresh(); toast("Your plan will renew as normal"); } });
  if (!b.data) return <div className="grid gap-4"><Shimmer className="h-32" /><Shimmer className="h-72" /></div>;
  const d = b.data;
  const paid = d.plan !== "free";
  const pct = Math.min(100, (d.usage.used / d.usage.limit) * 100);

  return (
    <div className="flex flex-col gap-10">
      <Section title="Current plan">
        <div className="flex flex-col gap-4 rounded-[16px] border border-grey-100 p-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="ts-lg flex items-center gap-2 text-grey-900">{planName(d.plan)}{paid && <span className="ts-sm text-grey-400">billed {d.interval === "year" ? "yearly" : "monthly"}</span>}</div>
              <p className="ts-sm mt-0.5 text-grey-500">{!paid ? "Free forever. Upgrade when you want Iris to search and track for you."
                : d.cancelAtPeriodEnd ? `Ends on ${date(d.renewsAt)}. You keep everything until then, and your data stays after.` : `Renews on ${date(d.renewsAt)}.`}</p>
            </div>
            {paid && (d.cancelAtPeriodEnd ? <Btn variant="outline" onClick={() => resume.mutate()}>Keep my plan</Btn>
              : confirm ? <div className="flex gap-2"><Btn variant="outline" onClick={() => setConfirm(false)}>Never mind</Btn><Btn variant="danger" onClick={() => cancel.mutate()}>Cancel at period end</Btn></div>
              : <Btn variant="ghost" onClick={() => setConfirm(true)}>Cancel plan</Btn>)}
          </div>
          <div className="flex flex-col gap-2">
            <div className="ts-sm flex justify-between text-grey-500"><span>Applications this period</span><span className="tabular-nums text-grey-900">{d.usage.used} of {d.usage.limit}</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-grey-50"><div className={cn("h-full rounded-full", pct >= 80 ? "bg-orange-500" : "bg-purple-400")} style={{ width: `${pct}%` }} /></div>
            <p className="ts-xs text-grey-400">Resets on {date(d.usage.periodEnd)}. Failed or cancelled applications aren't counted.</p>
          </div>
        </div>
      </Section>

      <Section title="Plans" lead="Lab build: switching plans takes effect straight away and nothing is charged.">
        <Tabs value={interval} onChange={setIv} tabs={[{ value: "month", label: "Monthly" }, { value: "year", label: "Yearly · 2 months free" }]} />
        <div className="grid gap-3 md:grid-cols-3">
          {PLANS.map((p) => {
            const current = d.plan === p.id;
            const monthly = interval === "year" ? Math.round(p.price.year / 12) : p.price.month;
            return (
              <div key={p.id} className={cn("flex flex-col gap-4 rounded-[16px] border p-4", p.id === "pro" ? "border-purple-300 bg-purple-50/40" : "border-grey-100")}>
                <div className="flex items-center gap-2"><span className="ts-md-bold text-grey-900">{p.name}</span>{current && <Pill tone="green">Current</Pill>}{p.id === "pro" && !current && <Pill tone="purple">Most picked</Pill>}</div>
                <div><span className="ts-title tabular-nums text-grey-900">${monthly}</span><span className="ts-sm text-grey-400"> / month</span></div>
                <p className="ts-sm text-grey-500">{p.blurb}</p>
                <ul className="flex flex-col gap-2">{p.features.map((f) => <li key={f} className="ts-sm flex gap-2 text-grey-600"><I.CheckFill className="mt-0.5 size-4 shrink-0 text-green-600" />{f}</li>)}</ul>
                <div className="mt-auto pt-2">
                  <Btn variant={current ? "outline" : p.id === "pro" ? "dark" : "outline"} size="md" className="w-full" disabled={current || change.isPending}
                    onClick={() => change.mutate({ plan: p.id, interval })}>{current ? "Your plan" : `Switch to ${p.name}`}</Btn>
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="Payment and invoices">
        <Row label="Payment method">
          <div className="flex min-h-[38px] flex-wrap items-center justify-between gap-3">
            <span className="ts-sm text-grey-900">{d.card ? <>{d.card.brand} ending {d.card.last4} <span className="text-grey-400">· expires {d.card.exp}</span></> : <span className="text-grey-500">No payment method on file</span>}</span>
            {d.card && <Btn variant="outline" onClick={() => toast("In production this opens the billing portal")}>Update</Btn>}
          </div>
        </Row>
        <Row label="Invoices">
          {!d.invoices.length ? <p className="ts-sm pt-2 text-grey-500">No invoices yet.</p> : (
            <div className="flex flex-col">
              {d.invoices.map((i) => (
                <div key={i.id} className="ts-sm grid h-11 grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-4 border-b border-grey-50 last:border-b-0">
                  <span className="truncate text-grey-900">{date(i.date)} <span className="text-grey-400">· {i.description}</span></span>
                  <span className="tabular-nums text-grey-900">${i.amount.toFixed(2)}</span>
                  <Pill tone="green">Paid</Pill>
                  <IconBtn label="Download invoice" onClick={() => toast("In production this downloads the PDF")}><I.Download /></IconBtn>
                </div>
              ))}
            </div>
          )}
        </Row>
      </Section>
    </div>
  );
}

// ---------- Account
export function AccountSettings() {
  const { data: me, isPending } = useMe();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [p, setP] = useState({ password: "", newPassword: "", confirm: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const change = useMutation({
    mutationFn: () => api.resetPassword({ password: p.password, newPassword: p.newPassword }),
    onSuccess: () => { toast("Password changed"); setP({ password: "", newPassword: "", confirm: "" }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't change your password"),
  });
  async function logout() { await api.logout().catch(() => {}); qc.clear(); nav("/login"); }
  const err = (k: string) => errs[k] && <p className="ts-xs mt-1 text-red-600">{errs[k]}</p>;
  return (
    <div className="flex flex-col gap-10">
      <Section title="Your account">
        {isPending ? <Shimmer className="h-24" /> : me && <>
          <Row label="Name"><div className="ts-sm flex min-h-[38px] items-center text-grey-900">{me.firstName} {me.lastName}</div></Row>
          <Row label="Email"><div className="ts-sm flex min-h-[38px] items-center text-grey-900">{me.email}</div></Row>
          <Row label="Joined"><div className="ts-sm flex min-h-[38px] items-center text-grey-900">{ago(me.createdAt)}</div></Row>
        </>}
      </Section>
      <Section title="Change password" lead="Use 8 to 20 characters.">
        <form className="flex flex-col gap-5" onSubmit={(e) => {
          e.preventDefault();
          const x: Record<string, string> = {};
          if (p.password.length < 8) x.password = "Enter your current password.";
          if (p.newPassword.length < 8 || p.newPassword.length > 20) x.newPassword = "Use 8 to 20 characters.";
          if (p.confirm !== p.newPassword) x.confirm = "These don't match.";
          setErrs(x); if (!Object.keys(x).length) change.mutate();
        }}>
          <Row label="Current password" htmlFor="pw-cur"><Input id="pw-cur" type="password" autoComplete="current-password" className="max-w-[360px]" value={p.password} onChange={(e) => setP({ ...p, password: e.target.value })} aria-invalid={!!errs.password} />{err("password")}</Row>
          <Row label="New password" htmlFor="pw-new"><Input id="pw-new" type="password" autoComplete="new-password" className="max-w-[360px]" value={p.newPassword} onChange={(e) => setP({ ...p, newPassword: e.target.value })} aria-invalid={!!errs.newPassword} />{err("newPassword")}</Row>
          <Row label="Confirm new password" htmlFor="pw-conf"><Input id="pw-conf" type="password" autoComplete="new-password" className="max-w-[360px]" value={p.confirm} onChange={(e) => setP({ ...p, confirm: e.target.value })} aria-invalid={!!errs.confirm} />{err("confirm")}</Row>
          <div className="flex justify-end"><Btn type="submit" variant="dark" size="md" disabled={change.isPending}>Change password</Btn></div>
        </form>
      </Section>
      <Section title="Log out" lead="You'll need your password to come back.">
        <div><Btn variant="danger" size="md" onClick={logout}><I.Logout />Log out</Btn></div>
      </Section>
    </div>
  );
}

// ---------- Connections: email (the Inbox connection), calendar, and the browser extension.
// Each one is a row that changes state in place: the button label morphs (Connect → Connecting → Disconnect),
// the details slide open under the name once it's connected, and disconnecting asks once, inline.

function Tile({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("grid size-10 shrink-0 place-items-center rounded-[10px] border border-grey-100 bg-white [&_img]:size-5 [&_svg]:size-5", className)}>{children}</span>;
}

/** "Disconnect" that turns into "Click again to disconnect" for 3 seconds, so it can't go by accident. */
function Disconnect({ onConfirm, busy }: { onConfirm: () => void; busy: boolean }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3000); return () => clearTimeout(t); }, [armed]);
  return (
    <Btn variant={armed ? "danger" : "outline"} disabled={busy} onClick={() => (armed ? onConfirm() : setArmed(true))} className="min-w-[104px]">
      <TextMorph>{busy ? "Disconnecting" : armed ? "Click to confirm" : "Disconnect"}</TextMorph>
    </Btn>
  );
}

function Connection({ icon, name, about, connected, detail, busy, onConnect, onDisconnect, locked, extra }: {
  icon: ReactNode; name: string; about: string; connected: boolean; detail?: ReactNode; busy: boolean;
  onConnect: () => void; onDisconnect: () => void; locked?: string; extra?: ReactNode;
}) {
  return (
    <motion.div layout transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col gap-4 border-b border-grey-50 py-4 last:border-0 sm:flex-row sm:items-start">
      <div className="flex min-w-0 flex-1 gap-3">
        <motion.div layout="position" className="relative self-start">
          <Tile>{icon}</Tile>
          <AnimatePresence>
            {connected && (
              <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                className="absolute -bottom-1 -right-1 grid size-4 place-items-center rounded-full bg-green-600 text-white ring-2 ring-white [&_svg]:size-2.5"><I.CheckFill /></motion.span>
            )}
          </AnimatePresence>
        </motion.div>
        <div className="min-w-0 flex-1">
          <div className="ts-sm flex items-center gap-2 text-grey-900">{name}</div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={connected ? "on" : "off"} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3, transition: { duration: 0.1 } }} transition={{ duration: 0.2 }} className="ts-sm text-grey-500">{connected && detail ? detail : about}</motion.div>
          </AnimatePresence>
          <AnimatePresence initial={false}>
            {connected && extra && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                <div className="pt-3">{extra}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 pl-[52px] sm:pl-0">
        {connected ? <Disconnect busy={busy} onConfirm={onDisconnect} />
          : <span data-tip={locked} className="inline-flex"><Btn variant="outline" disabled={busy || !!locked} onClick={onConnect} className="min-w-[104px]">
              {busy && <I.Loading className="animate-spin" />}<TextMorph>{busy ? "Connecting" : "Connect"}</TextMorph>
            </Btn></span>}
      </div>
    </motion.div>
  );
}

export function ConnectionSettings() {
  const qc = useQueryClient();
  const inbox = useInbox();
  const conns = useQuery({ queryKey: ["connections"], queryFn: api.connections });
  const proOk = useHasPlan("pro");
  const upgrade = useUpgrade();
  const mail = inbox.data?.connection ?? null;
  const cal = conns.data?.calendar ?? null;

  const [pendingMail, setPendingMail] = useState<"gmail" | "outlook" | null>(null);
  const connectMail = useMutation({
    mutationFn: api.connectInbox, onMutate: (p) => setPendingMail(p), onSettled: () => setPendingMail(null),
    onSuccess: (d) => { qc.setQueryData(["inbox"], d); toast(`Connected ${d.connection?.email}. Iris is reading the last 60 days.`); },
    onError: () => toast.error("Couldn't connect. Try again."),
  });
  const dropMail = useMutation({ mutationFn: api.disconnectInbox, onSuccess: () => { qc.invalidateQueries({ queryKey: ["inbox"] }); toast("Email disconnected"); } });
  const sync = useRefreshInbox();

  const [pendingCal, setPendingCal] = useState<"google" | "outlook" | null>(null);
  const setConns = (d: Connections) => qc.setQueryData(["connections"], d);
  const connectCal = useMutation({ mutationFn: api.connectCalendar, onMutate: (p) => setPendingCal(p), onSettled: () => setPendingCal(null), onSuccess: (d) => { setConns(d); toast(`Calendar connected as ${d.calendar?.email}`); } });
  const dropCal = useMutation({ mutationFn: api.disconnectCalendar, onSuccess: (d) => { setConns(d); toast("Calendar disconnected"); } });
  const patchCal = useMutation({ mutationFn: api.patchCalendar, onSuccess: setConns });

  const mailGo = (p: "gmail" | "outlook") => (proOk ? connectMail.mutate(p) : upgrade({ need: "pro", why: "Inbox sync is on Pro. Iris reads replies from employers and keeps your tracker up to date on its own." }));
  const mailRow = (p: "gmail" | "outlook", name: string) => {
    const on = mail?.provider === p;
    return (
      <Connection key={p} icon={<img src={`/logos/${p}.svg`} alt="" />} name={name}
        about={proOk ? "Read-only. Only emails from companies you applied to are kept." : "Read-only. Included in Pro and Max."}
        connected={on} detail={on ? `${mail!.email} · checked ${ago(mail!.lastSyncAt)}` : undefined}
        busy={pendingMail === p || (on && dropMail.isPending)} locked={mail && !on ? `Disconnect ${mail.provider === "gmail" ? "Gmail" : "Outlook"} first` : undefined}
        onConnect={() => mailGo(p)} onDisconnect={() => dropMail.mutate()}
        extra={on && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="ts-xs tabular-nums text-grey-400">{mail!.scanned.toLocaleString()} emails checked · {mail!.matched} about your applications</span>
            <Btn variant="ghost" onClick={() => sync.mutate()} disabled={sync.isPending}><I.Refresh3 className={cn(sync.isPending && "animate-spin")} /><TextMorph>{sync.isPending ? "Checking" : "Check now"}</TextMorph></Btn>
          </div>
        )} />
    );
  };
  const calRow = (p: "google" | "outlook", name: string, icon: ReactNode) => {
    const on = cal?.provider === p;
    return (
      <Connection key={p} icon={icon} name={name} about="Interviews Iris finds in your email are added for you."
        connected={on} detail={on ? `${cal!.email} · since ${date(cal!.connectedAt)}` : undefined}
        busy={pendingCal === p || (on && dropCal.isPending)} locked={cal && !on ? "Disconnect your other calendar first" : undefined}
        onConnect={() => connectCal.mutate(p)} onDisconnect={() => dropCal.mutate()}
        extra={on && (
          <label className="ts-sm flex items-center gap-3 text-grey-700">
            <Switch checked={cal!.addInterviews} onChange={(v) => patchCal.mutate({ addInterviews: v })} label="Add interviews automatically" />
            <TextMorph>{cal!.addInterviews ? "Adding interviews automatically" : "Interviews are not added"}</TextMorph>
          </label>
        )} />
    );
  };

  return (
    <div className="flex flex-col gap-10">
      <Section title="Email" lead="So Iris can spot interview invites, rejections and offers, and update your tracker for you. Connect one inbox.">
        {inbox.isPending ? <Shimmer className="h-[150px]" /> : <div className="flex flex-col">{mailRow("gmail", "Gmail")}{mailRow("outlook", "Outlook")}</div>}
      </Section>
      <Section title="Calendar" lead="Interviews go straight into your calendar with the meeting link, so nothing gets double-booked.">
        {conns.isPending ? <Shimmer className="h-[150px]" /> : (
          <div className="flex flex-col">
            {calRow("google", "Google Calendar", <img src="/logos/google-calendar.svg" alt="" />)}
            {calRow("outlook", "Outlook Calendar", <img src="/logos/outlook.svg" alt="" />)}
          </div>
        )}
      </Section>
      <Section title="Browser" lead="For sites that need you signed in, Iris applies through the extension in your own browser.">
        <div className="flex flex-col gap-4 py-1 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 gap-3">
            <Tile><img src="/logos/chrome.svg" alt="" /></Tile>
            <div className="min-w-0"><div className="ts-sm text-grey-900">Chrome extension</div><div className="ts-sm text-grey-500">Fills forms you open yourself, and applies where a login is needed.</div></div>
          </div>
          <a href="https://chromewebstore.google.com" target="_blank" rel="noreferrer" className="ml-[52px] sm:ml-0">
            <Btn variant="outline" tabIndex={-1} className="min-w-[104px]">Get it<I.ArrowRightUp /></Btn>
          </a>
        </div>
      </Section>
    </div>
  );
}
