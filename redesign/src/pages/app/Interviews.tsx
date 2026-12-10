import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, CalendarDays, CalendarPlus, Building, Copy, Lightbulb, Mail, Phone, Plus, Sparkles, Trash2, UsersRound, Video } from "@/ui/icons";
import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { api, type Interview } from "@/lib/api";
import { useInbox } from "./Inbox";
import { Button, Card, CompanyBadge, Empty, Field, Input, Menu, MenuItem, MenuLabel, Pill, Segmented, Select, Sheet, Skeleton, SkeletonRows, Textarea } from "@/ui";
import { PageBody, PageHeader } from "./AppShell";

const FORMAT = { video: { label: "Video", icon: <Video /> }, phone: { label: "Phone", icon: <Phone /> }, onsite: { label: "In person", icon: <Building /> } } as const;
const OUTCOME = { passed: { label: "Moved forward", tone: "green" }, rejected: { label: "Not moving forward", tone: "red" }, waiting: { label: "Waiting to hear", tone: "grey" } } as const;

const time = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
function dayLabel(iso: string) {
  const d = new Date(iso), t = new Date();
  const diff = Math.round((new Date(d.toDateString()).getTime() - new Date(t.toDateString()).getTime()) / 864e5);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });
}
function countdown(iso: string) {
  const h = (+new Date(iso) - Date.now()) / 36e5;
  if (h < 1) return `in ${Math.max(1, Math.round(h * 60))} min`;
  if (h < 36) return `in ${Math.round(h)} hours`;
  return `in ${Math.round(h / 24)} days`;
}
const isLink = (s: string) => /^(https?:\/\/)?[\w-]+\.[\w.-]+\//.test(s);

/** A plain .ics so the interview can go into any calendar. Built in the browser; nothing is uploaded. */
function downloadIcs(iv: Interview) {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const start = new Date(iv.startsAt), end = new Date(+start + iv.durationMins * 6e4);
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Iris//Interviews//EN", "BEGIN:VEVENT", `UID:${iv.id}@iris`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`,
    `SUMMARY:${iv.stage} · ${iv.companyName}`, `LOCATION:${iv.location}`, `DESCRIPTION:${iv.jobTitle} at ${iv.companyName}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = `${iv.companyName}-${iv.stage}.ics`.replace(/\s+/g, "-").toLowerCase();
  a.click();
}

export function useInterviews(enabled = true) {
  return useQuery({ queryKey: ["interviews"], queryFn: api.interviews, enabled });
}
function usePatch() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (p: { id: string; b: Partial<Interview> }) => api.patchInterview(p.id, p.b), onSuccess: () => qc.invalidateQueries({ queryKey: ["interviews"] }) });
}

function Where({ iv }: { iv: Interview }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 [&_svg]:size-3.5 [&_svg]:shrink-0">{FORMAT[iv.format].icon}<span className="truncate">{FORMAT[iv.format].label}{iv.format === "onsite" ? ` · ${iv.location.split(",").slice(-1)[0].trim()}` : ""}</span></span>
  );
}

function UpcomingRow({ iv, onOpen }: { iv: Interview; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className="grid w-full grid-cols-[72px_auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-ink/[0.025]">
        <div><div className="text-[14px] font-medium tabular-nums">{time(iv.startsAt)}</div><div className="text-[12.5px] text-ink/45">{iv.durationMins} min</div></div>
        <CompanyBadge name={iv.companyName} url={iv.url} size={32} />
        <div className="min-w-0">
          <div className="truncate text-[14px]">{iv.stage} <span className="text-ink/45">· {iv.companyName}</span></div>
          <div className="flex items-center gap-2 truncate text-[13px] text-ink/50"><Where iv={iv} />{iv.interviewers.length > 0 && <span className="truncate">· {iv.interviewers.map((p) => p.name).join(", ")}</span>}</div>
        </div>
        <span className="hidden text-[13px] text-iris-ink sm:inline">Prep</span>
      </button>
    </li>
  );
}

function PastRow({ iv, onOpen }: { iv: Interview; onOpen: () => void }) {
  const patch = usePatch();
  const o = iv.outcome ? OUTCOME[iv.outcome] : null;
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
      <CompanyBadge name={iv.companyName} url={iv.url} />
      <button type="button" onClick={onOpen} className="min-w-0 text-left">
        <div className="truncate text-[14px]">{iv.stage} <span className="text-ink/45">· {iv.companyName}</span></div>
        <div className="truncate text-[13px] text-ink/50">{new Date(iv.startsAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })} · {iv.jobTitle}</div>
      </button>
      <Menu align="end" trigger={({ toggle }) => (
        <button type="button" onClick={toggle} className="rounded-md hover:opacity-80">
          {o ? <Pill tone={o.tone}>{o.label}</Pill> : <Pill tone="orange">How did it go?</Pill>}
        </button>
      )}>
        {(close) => (
          <>
            <MenuLabel>How did it go?</MenuLabel>
            {(Object.keys(OUTCOME) as (keyof typeof OUTCOME)[]).map((k) => (
              <MenuItem key={k} active={iv.outcome === k} onClick={() => { close(); patch.mutate({ id: iv.id, b: { outcome: k } }); }}>{OUTCOME[k].label}</MenuItem>
            ))}
          </>
        )}
      </Menu>
    </li>
  );
}

function PrepBlock({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section>
      <h3 className="flex items-center gap-1.5 t-label [&_svg]:size-3.5">{icon}{title}</h3>
      <div className="mt-2 text-[13.5px] leading-[1.55] text-ink/70">{children}</div>
    </section>
  );
}

function InterviewSheet({ iv, onClose }: { iv: Interview | null; onClose: () => void }) {
  const qc = useQueryClient();
  const patch = usePatch();
  const prep = useQuery({ queryKey: ["prep", iv?.id], queryFn: () => api.prep(iv!.id), enabled: !!iv && iv.status === "scheduled" });
  const [notes, setNotes] = useState<string | null>(null);
  const remove = useMutation({ mutationFn: (id: string) => api.deleteInterview(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ["interviews"] }); toast.success("Interview removed"); onClose(); } });
  const upcoming = iv?.status === "scheduled";
  return (
    <Sheet open={!!iv} onClose={() => { setNotes(null); onClose(); }} title={iv ? `${iv.stage} · ${iv.companyName}` : ""} width={580}>
      {iv && (
        <div className="grid gap-6 p-5">
          <div className="flex items-start gap-3">
            <CompanyBadge name={iv.companyName} url={iv.url} size={40} />
            <div className="min-w-0 flex-1">
              <div className="text-[16px] font-semibold tracking-[-0.01em]">{dayLabel(iv.startsAt)}, {time(iv.startsAt)}</div>
              <div className="text-[13.5px] text-ink/50">{iv.durationMins} minutes · {iv.jobTitle}{upcoming ? ` · ${countdown(iv.startsAt)}` : ""}</div>
            </div>
            {iv.source === "inbox" && <Pill tone="blue" icon={<Mail />}>From your inbox</Pill>}
          </div>

          <div className="grid gap-2 rounded-xl border border-line p-4 text-[13.5px]">
            <div className="flex items-center gap-2"><span className="w-24 text-ink/50">Where</span><span className="flex min-w-0 flex-1 items-center gap-2"><Where iv={iv} /><span className="truncate text-ink/60">{iv.location}</span>
              <button type="button" aria-label="Copy" onClick={() => { navigator.clipboard?.writeText(iv.location); toast.success("Copied"); }} className="ml-auto text-ink/40 hover:text-ink"><Copy className="size-4" /></button></span></div>
            {iv.interviewers.length > 0 && <div className="flex items-start gap-2"><span className="w-24 shrink-0 text-ink/50">With</span><span>{iv.interviewers.map((p) => <span key={p.name} className="block">{p.name} <span className="text-ink/45">· {p.title}</span></span>)}</span></div>}
          </div>

          {upcoming && (
            <div className="flex flex-wrap gap-2">
              {iv.format === "video" && isLink(iv.location) && <a href={`https://${iv.location.replace(/^https?:\/\//, "")}`} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-ink px-3 text-[13.5px] font-medium text-white"><Video className="size-4" />Join</a>}
              <Button variant="outline" onClick={() => downloadIcs(iv)}><CalendarPlus />Add to calendar</Button>
              <Link to="/applications" onClick={onClose} className="inline-flex h-8 items-center gap-1 px-2 text-[13.5px] text-ink/55 hover:text-ink">What you sent<ArrowUpRight className="size-3.5" /></Link>
            </div>
          )}

          {upcoming && (
            <div className="grid gap-5 rounded-2xl bg-sunk/60 p-5">
              <div className="flex items-center gap-2 text-[14px] font-medium"><Sparkles className="size-4 text-iris" />Prep sheet</div>
              {prep.isPending ? <div className="grid gap-2"><Skeleton className="w-3/4" /><Skeleton className="w-2/3" /><Skeleton className="w-1/2" /></div> : prep.data && (
                <>
                  <PrepBlock title="The company" icon={<Building />}><p>{prep.data.about}</p></PrepBlock>
                  <PrepBlock title="What you told them" icon={<Mail />}>
                    <ul className="grid gap-1">{prep.data.claims.map((c) => <li key={c} className="flex gap-2"><span className="text-ink/30">–</span>{c}</li>)}</ul>
                    <p className="mt-1.5 text-[12.5px] text-ink/45">From your application. Be ready to back each one up.</p>
                  </PrepBlock>
                  <PrepBlock title="Likely questions" icon={<Lightbulb />}>
                    <ol className="grid list-decimal gap-1 pl-4 marker:text-ink/35">{prep.data.questions.map((q) => <li key={q}>{q}</li>)}</ol>
                  </PrepBlock>
                </>
              )}
            </div>
          )}

          <Field label="Your notes">
            <Textarea value={notes ?? iv.notes} onChange={(e) => setNotes(e.target.value)} placeholder={upcoming ? "What to mention, questions to ask…" : "How it went, names, salary band…"}
              onBlur={() => { if (notes !== null && notes !== iv.notes) patch.mutate({ id: iv.id, b: { notes } }, { onSuccess: () => toast.success("Notes saved") }); }} className="min-h-24" />
          </Field>
          <button type="button" onClick={() => remove.mutate(iv.id)} className="inline-flex items-center gap-1.5 justify-self-start text-[13px] text-ink/45 hover:text-bad"><Trash2 className="size-3.5" />Remove interview</button>
        </div>
      )}
    </Sheet>
  );
}

function AddInterview({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const jobs = useQuery({ queryKey: ["jobs", "for-interviews"], queryFn: () => api.jobs({ page: 1, limit: 100 }), enabled: open });
  const apps = (jobs.data?.data ?? []).filter((j) => j.status === "applied");
  const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  const [f, setF] = useState({ jobId: "", company: "", stage: "Recruiter screen", date: tomorrow, time: "10:00", durationMins: "30", format: "video" as Interview["format"], location: "" });
  const add = useMutation({
    mutationFn: () => {
      const j = apps.find((a) => a.id === f.jobId);
      return api.addInterview({ jobId: j?.id, companyName: j?.companyName ?? f.company, jobTitle: j?.jobTitle ?? "", url: j?.url, stage: f.stage, startsAt: new Date(`${f.date}T${f.time}`).toISOString(), durationMins: +f.durationMins, format: f.format, location: f.location });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["interviews"] }); toast.success("Interview added"); onClose(); },
  });
  return (
    <Sheet open={open} onClose={onClose} title="Add an interview" width={480}>
      <form className="grid gap-4 p-5" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
        <Field label="Application">
          <Select value={f.jobId} onChange={(e) => setF({ ...f, jobId: e.target.value })}>
            <option value="">Not in Iris</option>
            {apps.map((a) => <option key={a.id} value={a.id}>{a.jobTitle} · {a.companyName}</option>)}
          </Select>
        </Field>
        {!f.jobId && <Field label="Company"><Input value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></Field>}
        <Field label="Stage">
          <Select value={f.stage} onChange={(e) => setF({ ...f, stage: e.target.value })}>{["Recruiter screen", "Hiring manager", "Portfolio review", "Design exercise review", "Technical", "Final panel"].map((s) => <option key={s}>{s}</option>)}</Select>
        </Field>
        <div className="grid grid-cols-[1fr_110px_100px] gap-2">
          <Field label="Date"><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="Time"><Input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></Field>
          <Field label="Minutes"><Input inputMode="numeric" value={f.durationMins} onChange={(e) => setF({ ...f, durationMins: e.target.value.replace(/\D/g, "") })} /></Field>
        </div>
        <Field label="Format">
          <Segmented value={f.format} onChange={(v) => setF({ ...f, format: v })} options={(Object.keys(FORMAT) as Interview["format"][]).map((k) => ({ value: k, label: FORMAT[k].label }))} />
        </Field>
        <Field label={f.format === "video" ? "Meeting link" : f.format === "phone" ? "Phone number" : "Address"}><Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
        <Button type="submit" loading={add.isPending} disabled={!f.jobId && !f.company.trim()}>Add interview</Button>
      </form>
    </Sheet>
  );
}

export default function Interviews() {
  const list = useInterviews();
  const inbox = useInbox();
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const all = list.data ?? [];
  const upcoming = useMemo(() => all.filter((i) => i.status === "scheduled" && +new Date(i.startsAt) > Date.now() - 36e5).sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt)), [all]);
  const past = useMemo(() => all.filter((i) => !upcoming.includes(i)).sort((a, b) => +new Date(b.startsAt) - +new Date(a.startsAt)), [all, upcoming]);
  const days = useMemo(() => { const m = new Map<string, Interview[]>(); upcoming.forEach((i) => { const k = dayLabel(i.startsAt); m.set(k, [...(m.get(k) ?? []), i]); }); return [...m]; }, [upcoming]);
  const next = upcoming[0];
  const passRate = past.filter((i) => i.outcome).length ? Math.round((past.filter((i) => i.outcome === "passed").length / past.filter((i) => i.outcome).length) * 100) : null;

  return (
    <>
      <PageHeader title="Interviews" lead="Every interview, with what you sent them and what to prepare."
        actions={<Button variant="outline" onClick={() => setAdding(true)}><Plus />Add interview</Button>} />
      <PageBody className="grid gap-8">
        {inbox.data && !inbox.data.connection && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-sunk/70 px-4 py-2.5 text-[13px] text-ink/60">
            <Mail className="size-4 text-ink/45" />Connect your email and invites add themselves here.
            <Link to="/inbox" className="ml-auto font-medium text-iris-ink hover:underline">Connect email</Link>
          </div>
        )}

        {list.isPending ? <Card><SkeletonRows rows={4} /></Card> : all.length === 0 ? (
          <Card><Empty icon={<CalendarDays />} title="No interviews yet" body="When a company invites you, it shows up here with a prep sheet. You can add one yourself too."
            action={<Button variant="outline" onClick={() => setAdding(true)}><Plus />Add interview</Button>} /></Card>
        ) : (
          <>
            {next && (
              <Card className="flex flex-wrap items-center gap-4 p-5">
                <CompanyBadge name={next.companyName} url={next.url} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="t-label">Next up · {countdown(next.startsAt)}</div>
                  <div className="mt-1 text-[17px] font-semibold tracking-[-0.015em]">{next.stage} with {next.companyName}</div>
                  <div className="text-[13.5px] text-ink/50">{dayLabel(next.startsAt)}, {time(next.startsAt)} · {next.durationMins} min · {next.interviewers.map((p) => p.name).join(", ") || FORMAT[next.format].label}</div>
                </div>
                <Button onClick={() => setOpen(next.id)}><Sparkles />Open prep sheet</Button>
              </Card>
            )}

            <section>
              <div className="mb-3 flex items-baseline justify-between"><h2 className="t-title">Upcoming</h2><span className="text-[13px] text-ink/45">{upcoming.length} scheduled</span></div>
              {days.length === 0 ? <Card><Empty icon={<CalendarDays />} title="Nothing scheduled" className="py-8" /></Card> : (
                <div className="grid gap-4">
                  {days.map(([label, ivs]) => (
                    <div key={label}>
                      <div className="mb-1.5 px-1 text-[13px] font-medium text-ink/55">{label}</div>
                      <Card className="overflow-hidden"><ul className="divide-y divide-line">{ivs.map((iv) => <UpcomingRow key={iv.id} iv={iv} onOpen={() => setOpen(iv.id)} />)}</ul></Card>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {past.length > 0 && (
              <section>
                <div className="mb-3 flex items-baseline justify-between">
                  <h2 className="t-title">Past</h2>
                  {passRate !== null && <span className="flex items-center gap-1.5 text-[13px] text-ink/45"><UsersRound className="size-3.5" />Moved forward after {passRate}% of interviews</span>}
                </div>
                <Card className="overflow-hidden"><ul className="divide-y divide-line">{past.map((iv) => <PastRow key={iv.id} iv={iv} onOpen={() => setOpen(iv.id)} />)}</ul></Card>
              </section>
            )}
          </>
        )}
      </PageBody>
      <InterviewSheet iv={all.find((i) => i.id === open) ?? null} onClose={() => setOpen(null)} />
      <AddInterview open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

