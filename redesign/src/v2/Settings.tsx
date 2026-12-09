// Settings in the Section 2 language: page title + tabs, then settings sections (title, why, rows).
// Profile reuses the shared profile form fields (the same ones onboarding uses), wrapped in v2 sections.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { normalise, ProfileSkeleton, SECTIONS, validate, type Errors } from "@/components/profile-form";
import { useResumes } from "@/components/resumes";
import { PLANS, planName, useBilling, useChangePlan, type Interval } from "@/components/billing";
import { api, type Profile, type Resume } from "@/lib/api";
import { useMe } from "@/lib/session";
import { ago, Btn, cn, EmptyState, IconBtn, Page, Pill, Shimmer, TableHead, Tabs } from "./ui";
import { Input, Row, Section } from "./form";
import { Menu, MenuItem } from "./ui";
import * as I from "./icons";

const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : "");
const TABS = [{ value: "application-profile", label: "Profile" }, { value: "resumes", label: "Resumes" }, { value: "billing", label: "Plan and billing" }, { value: "account", label: "Account" }];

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
function ProfileSection({ s, base }: { s: (typeof SECTIONS)[number]; base: Profile }) {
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
      {isPending || !base ? <ProfileSkeleton /> : SECTIONS.map((s) => <ProfileSection key={s.id} s={s} base={base} />)}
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
    <Section title="Resumes" lead="Keep a few versions for different kinds of roles. The default is used unless you pick another when applying.">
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
