// Figma: Frame 2147226757 (list), 2147226759 (board), 2147226758 (cover letters) and their side panels.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { PdfIcon, PlaceIcon, placeSummary } from "./places";
import { toast } from "sonner";
import { api, type AppStatus, type CoverLetter, type JobApplication, type ResponseStatus } from "@/lib/api";
import { fileSize } from "@/lib/format";
import { needsYou } from "@/lib/status";
import { useJobMutations } from "@/components/application";
import { chip, Input, Switch } from "./form";
import { AnswerBox } from "./answer-help";
import { Link } from "react-router";
import { ApplyButton } from "./Shell";
import { LiveCard } from "./Live";
import { useAllJobs } from "./Overview";
import {
  ago, APP_STATUS, Btn, category, Check, Chip, cn, dayGroup, Detail, EmptyState, Footer, GroupRow, JobTitle, Logo, Page,
  PanelHead, PanelSection, PanelTabs, REPLY, ReplyLabel, Shimmer, SidePanel, Square, StatusPill, Tabs, TableHead, ViewSwitch, SearchBox, groupBy, Menu, MenuItem, MenuRule, LinkPill, TONE_TEXT,
} from "./ui";
import * as I from "./icons";
import { Related } from "./related";

type Tab = "applications" | "letters";
type Layout = "list" | "board";
const COLS = "grid grid-cols-[38px_minmax(240px,1fr)_190px_180px_180px_150px] items-center";
const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return null; } };

// ---------- shared toolbar pieces
function FilterMenu({ status, reply, onStatus, onReply, onClear }: { status: AppStatus | null; reply: ResponseStatus | null; onStatus: (s: AppStatus | null) => void; onReply: (r: ResponseStatus | null) => void; onClear: () => void }) {
  const n = +!!status + +!!reply;
  return (
    <Menu align="end" className="w-[230px]" trigger={({ toggle, open }) => (
      <button type="button" onClick={toggle} aria-expanded={open}
        className={cn("ts-sm flex h-[38px] items-center gap-1.5 rounded-[10px] border border-grey-100 px-3 text-grey-600 hover:bg-grey-25 [&_svg]:size-4", n && "bg-grey-50")}>
        <I.Filter />Filter{n ? <span className="tabular-nums text-grey-400">{n}</span> : null}<I.Down />
      </button>
    )}>
      {(close) => <>
        {(Object.keys(APP_STATUS) as AppStatus[]).map((s) => <MenuItem key={s} removable active={status === s} icon={APP_STATUS[s].icon} tone={APP_STATUS[s].tone} onClick={() => { onStatus(status === s ? null : s); close(); }}>{APP_STATUS[s].label}</MenuItem>)}
        <MenuRule />
        {(Object.keys(REPLY) as ResponseStatus[]).map((r) => <MenuItem key={r} removable active={reply === r} icon={<Square color={REPLY[r].color} />} onClick={() => { onReply(reply === r ? null : r); close(); }}>{REPLY[r].label}</MenuItem>)}
        {n > 0 && <><MenuRule /><MenuItem danger onClick={() => { onClear(); close(); }}>Clear all filters</MenuItem></>}
      </>}
    </Menu>
  );
}
/** One active filter, shown under the toolbar so it's visible without opening the menu. The × removes it. */
function FilterChip({ label, children, onRemove }: { label: string; children: ReactNode; onRemove: () => void }) {
  return (
    <span className="ts-sm inline-flex h-7 items-center gap-1.5 rounded-[8px] border border-grey-100 bg-white pl-2 pr-1 text-grey-900">
      <span className="text-grey-400">{label}</span>{children}
      <button type="button" aria-label={`Remove ${label.toLowerCase()} filter`} onClick={onRemove}
        className="grid size-5 place-items-center rounded-[6px] text-grey-400 transition-[background-color,color,transform] duration-150 hover:bg-grey-50 hover:text-grey-900 active:scale-[0.94]"><I.Close className="size-3.5" /></button>
    </span>
  );
}
function ReplyMenu({ app, children }: { app: JobApplication; children: ReactNode }) {
  const { respond } = useJobMutations();
  return (
    <Menu className="w-[210px]" trigger={({ toggle }) => (
      <button type="button" onClick={(e) => { e.stopPropagation(); toggle(); }} className="rounded-[6px] px-1 py-0.5 -mx-1 transition-colors hover:bg-grey-50">{children}</button>
    )}>
      {(close) => <>
        {(Object.keys(REPLY) as ResponseStatus[]).map((r) => <MenuItem key={r} active={app.responseStatus === r} icon={<Square color={REPLY[r].color} />}
          onClick={() => { close(); respond.mutate({ id: app.id, r }); }}>{REPLY[r].label}</MenuItem>)}
      </>}
    </Menu>
  );
}

// ---------- the job panel

/** "Remote +1", "United Kingdom +2": the first place and how many more. The full list is in the panel. */
function Where({ locations }: { locations?: string[] }) {
  const w = placeSummary(locations ?? []);
  if (!w) return <span className="text-grey-300">Not listed</span>;
  return (
    <span className="ts-sm inline-flex min-w-0 items-center gap-2 text-grey-700" data-tip={locations!.join(" · ")}>
      <PlaceIcon label={w.first} /><span className="truncate">{w.text}</span>{w.more > 0 && <span className="shrink-0 text-grey-400">+{w.more}</span>}
    </span>
  );
}

const when = (iso: string) => {
  const d = new Date(iso);
  const time = d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(" ", "").toUpperCase();
  const recent = Date.now() - +d < 6 * 864e5;
  return `${recent ? d.toLocaleDateString("en-GB", { weekday: "long" }) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${time}`;
};
const minus = (iso: string, min: number) => new Date(+new Date(iso) - min * 6e4).toISOString();

type Event = { at: string; icon: ReactNode; tone: string; who: string; text: string; meta?: ReactNode; card?: ReactNode };
/** What happened to this application, newest first, grouped by week like a feed. Big events get a coloured
 *  icon and, where there's something to read, a quoted card you can fold away. Small ones stay grey. */
function Activity({ app, answers, resume, onAnswers }: { app: JobApplication; answers: { question: string; answer: string }[]; resume?: string; onAnswers: () => void }) {
  const [shut, setShut] = useState<number[]>([]);
  const site = host(app.url) ?? "the company's site";
  const why = answers.find((a) => /why/i.test(a.question) && a.answer);
  const items = ([
    { at: app.createdAt, icon: <I.PlusIcon />, tone: "bg-grey-400", who: app.appliedUsingExtension ? "Chrome extension" : "You", text: app.appliedUsingExtension ? "added this role from the posting." : "added this role to Iris.",
      meta: <>{app.companyName}<I.Right className="size-3.5" />{app.jobTitle}</> },
    app.appliedAt && { at: minus(app.appliedAt, 7), icon: <I.FileSearch />, tone: "bg-grey-400", who: "Iris", text: `opened the application on ${site}.` },
    app.appliedAt && { at: minus(app.appliedAt, 3), icon: <I.PencilAI />, tone: "bg-purple-400", who: "Iris", text: `filled in ${answers.length || "the"} ${answers.length === 1 ? "answer" : "answers"} from your profile.`,
      meta: <button type="button" onClick={onAnswers} className="text-grey-900 hover:underline">See every answer</button>,
      card: why && <><span className="text-grey-400">{why.question}</span><br />{why.answer}</> },
    app.appliedAt && { at: app.appliedAt, icon: <I.CheckFill />, tone: "bg-green-600", who: "Iris", text: `submitted your application to ${app.companyName}.`,
      meta: resume && <>Sent with {resume}</> },
    app.haltReason && { at: app.updatedAt, icon: <I.PauseCircle />, tone: "bg-orange-500", who: "Iris", text: "paused and needs an answer from you.", card: app.haltReason },
    app.failureReason && { at: app.updatedAt, icon: <I.Close />, tone: "bg-red-500", who: "Iris", text: "couldn't submit the application.", card: app.failureReason },
    app.cancellationReason && { at: app.updatedAt, icon: <I.Close />, tone: "bg-grey-400", who: "You", text: "cancelled this application.", card: app.cancellationReason },
    app.responseStatus !== "none" && { at: app.updatedAt, icon: <I.Reply />, tone: "", who: "You", text: `marked the reply as ${REPLY[app.responseStatus].label}.` },
  ].filter(Boolean) as Event[]).sort((a, b) => +new Date(b.at) - +new Date(a.at));
  const groups = groupBy(items, (e) => dayGroup(e.at));
  let n = 0;
  return (
    <div className="flex flex-col gap-6">
      {groups.map((g) => (
        <section key={g.label} className="flex flex-col gap-3">
          <h3 className="ts-sm-bold text-grey-900">{g.label}</h3>
          <ol>
            {g.items.map((e, i) => {
              const k = n++; const open = !shut.includes(k); const last = i === g.items.length - 1;
              return (
                <li key={k} className="relative flex gap-3 pb-5 last:pb-0">
                  {!last && <span aria-hidden className="absolute bottom-0 left-[11px] top-7 w-[1.5px] rounded-full bg-grey-100" />}
                  <span className={cn("relative grid size-6 shrink-0 place-items-center rounded-full text-white [&_svg]:size-3.5", e.tone)} style={e.tone ? undefined : { background: REPLY[app.responseStatus].color }}>{e.icon}</span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1 pt-0.5">
                    <div className="ts-sm flex items-start gap-1.5">
                      <p className="min-w-0 text-grey-500"><span className="text-grey-900">{e.who}</span> {e.text}</p>
                      {e.card && <button type="button" aria-label={open ? "Hide details" : "Show details"} aria-expanded={open} onClick={() => setShut((s) => open ? [...s, k] : s.filter((x) => x !== k))}
                        className="mt-0.5 grid size-4 shrink-0 place-items-center rounded text-grey-400 hover:text-grey-900"><I.Down className={cn("size-4 transition-transform duration-200", open && "rotate-180")} /></button>}
                    </div>
                    <p className="ts-xs flex flex-wrap items-center gap-x-2 text-grey-400">{when(e.at)}{e.meta && <><span aria-hidden>·</span><span className="inline-flex items-center gap-1 text-grey-600">{e.meta}</span></>}</p>
                    <AnimatePresence initial={false}>
                      {e.card && open && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} className="overflow-hidden">
                          <div className="mt-1.5 rounded-[10px] border border-grey-100 bg-white py-2.5 pl-3 pr-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                            <p className="ts-sm border-l-2 border-grey-200 pl-3 text-grey-900">{e.card}</p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
/**
 * What Iris needs from you, answered right here in the panel (it used to open a second sheet on top that repeated
 * the title and status). Answers can also go to the Answer bank so the next form doesn't stop on the same question.
 * Anything bigger than the panel links to its own page instead of stacking another panel.
 */
function NeedsYou({ app }: { app: JobApplication }) {
  const qc = useQueryClient();
  const { retry } = useJobMutations();
  const blocked = app.status === "blocked";
  const { data, isPending } = useQuery({ queryKey: ["user-action", app.id], queryFn: () => api.userAction(app.id), enabled: blocked });
  const [vals, setVals] = useState<Record<string, string>>({});
  const [bank, setBank] = useState(true);
  const fields = data?.layout ?? [];
  const ready = fields.length > 0 && fields.every((f) => vals[f.field_name]?.trim());
  const submit = useMutation({
    mutationFn: async () => {
      await api.submitUserAction(app.id, data!.id, fields.map((f) => ({ field_name: f.field_name, value: vals[f.field_name] ?? "" })));
      if (bank) await Promise.all(fields.map((f) => api.addAnswer({ category: "Other", question: f.field_name, answer: vals[f.field_name] })));
    },
    onSuccess: () => {
      toast(bank ? `Sent, and saved to your Answer bank. Iris is picking ${app.companyName} back up.` : `Sent. Iris is picking ${app.companyName} back up.`);
      qc.invalidateQueries({ queryKey: ["jobs"] }); qc.invalidateQueries({ queryKey: ["answers"] });
    },
    onError: () => toast.error("Couldn't send that. Try again."),
  });

  if (app.status === "failed" || app.status === "halted") return (
    <div className={cn("flex items-center gap-3 rounded-[10px] p-3", app.status === "failed" ? "bg-red-50" : "bg-orange-50")}>
      <span className={cn("ts-sm flex-1", app.status === "failed" ? "text-red-600" : "text-orange-600")}>
        {app.status === "failed" ? app.failureReason ?? "Something went wrong." : app.haltReason ?? "Iris paused this application."}
      </span>
      <Btn variant="raised" onClick={() => retry.mutate(app.id)}>Try again</Btn>
    </div>
  );
  return (
    <section aria-label="Iris needs you" className="rounded-[16px] bg-orange-50 p-1">
      <div className="ts-sm flex items-center gap-2 px-3 py-2.5 text-orange-600 [&_svg]:size-4">
        <I.Alert /><span className="flex-1">{fields.length > 1 ? `${fields.length} questions before Iris can finish` : "One question before Iris can finish"}</span>
      </div>
      {isPending ? <div className="grid gap-2 p-3"><Shimmer className="h-4 w-2/3" /><Shimmer className="h-[38px]" /></div> : (
        <form className="flex flex-col gap-4 rounded-[12px] bg-white p-3" onSubmit={(e) => { e.preventDefault(); if (ready) submit.mutate(); }}>
          {data?.action_details && <p className="ts-sm text-grey-500">{data.action_details}</p>}
          {fields.map((f, i) => {
            const id = `${app.id}-q${i}`;
            const set = (v: string) => setVals((x) => ({ ...x, [f.field_name]: v }));
            return (
              <div key={f.field_name} className="flex flex-col gap-1.5">
                <label htmlFor={id} className="ts-sm text-grey-900">{f.field_name}</label>
                {f.options?.length ? (
                  <div role="radiogroup" aria-label={f.field_name} className="flex flex-wrap gap-2">
                    {f.options.map((o) => (
                      <button key={o} type="button" role="radio" aria-checked={vals[f.field_name] === o} onClick={() => set(o)} className={chip(vals[f.field_name] === o)}>{o}</button>
                    ))}
                  </div>
                ) : f.component === "textarea"
                  ? <AnswerBox id={id} question={f.field_name} value={vals[f.field_name] ?? ""} onChange={set} />
                  : <Input id={id} value={vals[f.field_name] ?? ""} onChange={(e) => set(e.target.value)} placeholder={f.description ?? "Your answer"} />}
                {f.description && !f.options?.length && f.component === "textarea" && <p className="ts-xs text-grey-400">{f.description}</p>}
              </div>
            );
          })}
          <label className="ts-sm flex items-center gap-3 text-grey-700">
            <Switch checked={bank} onChange={setBank} label="Also save to my Answer bank" />
            <span className="flex-1">Also save to my Answer bank</span>
            <Link to="/answers" className="ts-xs text-grey-400 hover:text-grey-900">Open Answer bank</Link>
          </label>
          <div><Btn type="submit" variant="dark" disabled={!ready || submit.isPending}>{submit.isPending && <I.Loading className="animate-spin" />}Send to Iris</Btn></div>
        </form>
      )}
    </section>
  );
}

function JobPanel({ app, onClose }: { app: JobApplication; onClose: () => void }) {
  const [tab, setTab] = useState<"answers" | "letter" | "activity">("answers");
  const { remove } = useJobMutations();
  const data = useQuery({ queryKey: ["application-data", app.id], queryFn: () => api.applicationData(app.id), enabled: app.hasApplicationData });
  const qs = data.data?.questions ?? [];
  const site = host(app.url);
  return (
    <div className="flex flex-col gap-8 px-5 py-6">
      <PanelHead logo={<Logo name={app.companyName} url={app.url} />} title={app.jobTitle} company={app.companyName} url={app.url} onClose={onClose}>
        <Chip icon={<I.Group />}>{category(app.jobTitle)}</Chip>
        {site && <LinkPill href={app.url}>{site}</LinkPill>}
      </PanelHead>

      <PanelSection title="Details">
        <div className="grid gap-2">
          <Detail icon={<I.SemicircleDash />} label="Status"><StatusPill status={app.status} /></Detail>
          <Detail icon={<I.Reply />} label="Reply"><ReplyMenu app={app}><ReplyLabel reply={app.responseStatus} /></ReplyMenu></Detail>
          <Detail icon={<I.MapPin />} label={app.locations && app.locations.length > 1 ? "Locations" : "Location"}>
            {app.locations?.length ? <div className="flex flex-wrap gap-1.5 py-0.5">{app.locations.map((l) => (
              <span key={l} className="ts-sm inline-flex h-6 items-center gap-1.5 rounded-[6px] bg-grey-50 px-2 text-grey-900"><PlaceIcon label={l} />{l}</span>
            ))}</div> : <span className="text-grey-300">Not listed</span>}
          </Detail>
          <Detail icon={<I.CalendarMonth />} label="Added"><span className="text-grey-300">{ago(app.createdAt)}</span></Detail>
        </div>
      </PanelSection>

      {(needsYou(app.status) || app.status === "failed") && <NeedsYou key={app.id} app={app} />}

      {app.status === "processing" && <LiveCard key={app.id} app={app} />}

      <Related jobId={app.id} from="application" />

      <div className="flex flex-col gap-4">
        <PanelTabs value={tab} onChange={setTab} tabs={[{ value: "answers", label: "Answers", count: qs.length }, { value: "letter", label: "Cover letter" }, { value: "activity", label: "Activity" }]} />
        {tab === "answers" && (data.isLoading ? <Shimmer className="h-24" /> : qs.length ? qs.map((q, i) => (
          <div key={i} className="grid gap-1">
            <div className="ts-sm text-grey-400">{q.question}{!q.is_optional && <span className="text-red-600">*</span>}</div>
            <div className="ts-sm text-grey-900">{q.answer || <span className="text-grey-300">Left blank</span>}</div>
          </div>
        )) : <p className="ts-sm text-grey-400">{app.hasApplicationData ? "This form had no questions." : "Answers show up here once Iris submits the form."}</p>)}
        {tab === "letter" && <p className="ts-sm whitespace-pre-line text-grey-900">{data.data?.cover_letter || <span className="text-grey-400">No cover letter was sent with this one.</span>}</p>}
        {tab === "activity" && <Activity app={app} answers={qs} resume={data.data?.resume.displayName ?? data.data?.resume.fileName} onAnswers={() => setTab("answers")} />}
      </div>

      {data.data?.resume && (
        <div className="flex h-11 items-center gap-2 rounded-[10px] bg-grey-50 px-3">
          <PdfIcon />
          <span className="ts-sm min-w-0 flex-1 truncate text-grey-800">{data.data.resume.displayName || data.data.resume.fileName}</span>
          <span className="ts-xs text-grey-300">{fileSize(data.data.resume.fileSize)}</span>
        </div>
      )}
      <div><Btn variant="danger" size="sm" onClick={() => { remove.mutate(app.id); onClose(); }}><I.Delete2 />Delete</Btn></div>
    </div>
  );
}

// ---------- list
function List({ apps, openId, onOpen }: { apps: JobApplication[]; openId: string | null; onOpen: (id: string) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const { remove } = useJobMutations();
  const groups = groupBy(apps, (a) => dayGroup(a.createdAt));
  const toggle = (ids: string[], on: boolean) => setPicked((p) => on ? [...new Set([...p, ...ids])] : p.filter((x) => !ids.includes(x)));
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[1010px]">
        <TableHead className={COLS}>
          <Check header label="Select all" checked={picked.length === apps.length} indeterminate={picked.length > 0 && picked.length < apps.length} onChange={(v) => setPicked(v ? apps.map((a) => a.id) : [])} />
          {picked.length ? <span className="col-span-5 flex items-center gap-3 px-3 text-grey-900">{picked.length} selected
            <button type="button" className="text-red-600 hover:underline" onClick={() => { picked.forEach((id) => remove.mutate(id)); setPicked([]); }}>Delete</button>
            <button type="button" className="text-grey-500 hover:underline" onClick={() => setPicked([])}>Clear</button></span>
            : <><span className="px-3">Company</span><span className="px-3">Location</span><span className="px-3 text-right">Status</span><span className="px-3 text-right">Reply</span><span className="px-3 text-right">Added</span></>}
        </TableHead>
        {groups.map((g, gi) => {
          const ids = g.items.map((a) => a.id);
          const all = ids.every((id) => picked.includes(id));
          return (
            <div key={g.label}>
              {(gi > 0 || groups.length > 1) && (
                <GroupRow label={g.label} className="mt-px bg-grey-25">
                  <Check label={`Select ${g.label}`} checked={all} indeterminate={!all && ids.some((id) => picked.includes(id))} onChange={(v) => toggle(ids, v)} />
                </GroupRow>
              )}
              {g.items.map((a) => (
                <div key={a.id} role="button" tabIndex={0} onClick={() => onOpen(a.id)} onKeyDown={(e) => e.key === "Enter" && onOpen(a.id)}
                  className={cn(COLS, "h-[72px] cursor-pointer border-b border-grey-50 px-2 transition-colors hover:bg-grey-25", openId === a.id && "bg-grey-25")}>
                  <Check label={`Select ${a.jobTitle}`} checked={picked.includes(a.id)} onChange={(v) => toggle([a.id], v)} />
                  <div className="flex min-w-0 items-center gap-3 px-3"><Logo name={a.companyName} url={a.url} /><JobTitle title={a.jobTitle} company={a.companyName} /></div>
                  <span className="flex min-w-0 px-3"><Where locations={a.locations} /></span>
                  <span className="flex justify-end px-3"><StatusPill status={a.status} /></span>
                  <span className="flex justify-end px-3"><ReplyMenu app={a}><ReplyLabel reply={a.responseStatus} /></ReplyMenu></span>
                  <span className="ts-sm px-3 text-right text-grey-400">{ago(a.createdAt)}</span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- board: one column per reply; drag a card to change it
const BOARD: ResponseStatus[] = ["none", "interviewing", "offer", "offer_accepted", "rejected"];
function Board({ apps, openId, onOpen }: { apps: JobApplication[]; openId: string | null; onOpen: (id: string) => void }) {
  const { respond } = useJobMutations();
  const [over, setOver] = useState<ResponseStatus | null>(null);
  const col = (r: ResponseStatus) => apps.filter((a) => (a.responseStatus === "ghosted" ? "none" : a.responseStatus) === r);
  return (
    <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:-mx-10 sm:px-10">
      {BOARD.map((r) => (
        <section key={r} aria-label={REPLY[r].label}
          onDragOver={(e) => { e.preventDefault(); setOver(r); }} onDragLeave={() => setOver(null)}
          onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData("text/plain"); const a = apps.find((x) => x.id === id); if (a && a.responseStatus !== r) { respond.mutate({ id, r }); toast(`Moved to ${REPLY[r].label}`); } }}
          className={cn("flex w-[340px] shrink-0 flex-col gap-1 rounded-[12px] bg-grey-25 px-1.5 py-1 transition-shadow xl:w-[420px]", over === r && "ring-2 ring-purple-200")}>
          <header className="flex h-9 items-center gap-2 px-3"><ReplyLabel reply={r} /><span className="ts-sm text-grey-400 tabular-nums">{col(r).length}</span></header>
          <div className="flex min-h-[120px] flex-col gap-[5px]">
            {col(r).map((a) => (
              <article key={a.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", a.id)} onClick={() => onOpen(a.id)}
                className={cn("flex cursor-pointer flex-col gap-8 rounded-[10px] border bg-white p-4 transition-colors active:cursor-grabbing", openId === a.id ? "border-grey-300" : "border-grey-100 hover:border-grey-200")}>
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-3"><Logo name={a.companyName} url={a.url} /><JobTitle title={a.jobTitle} company={a.companyName} size="md" /></div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2"><Chip icon={<I.Group />}>{category(a.jobTitle)}</Chip><Where locations={a.locations} />{host(a.url) && <LinkPill href={a.url}>{host(a.url)}</LinkPill>}</div>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <StatusPill status={a.status} />
                  <span className="ts-sm flex items-center gap-2 text-grey-400"><I.CalendarMonth className="size-[18px]" />{ago(a.createdAt)}</span>
                </div>
              </article>
            ))}
            {!col(r).length && <p className="ts-sm px-3 py-6 text-center text-grey-300">Drag a card here</p>}
          </div>
        </section>
      ))}
    </div>
  );
}

// ---------- cover letters
function LetterPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient();
  const { data, isPending } = useQuery({ queryKey: ["letter", id], queryFn: () => api.letter(id) });
  const del = useMutation({ mutationFn: () => api.deleteLetter(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ["letters"] }); toast("Cover letter deleted"); onClose(); } });
  const ed = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ed.current && data) ed.current.innerText = data.coverLetter ?? data.coverLetterPreview; }, [data]);
  const cmd = (c: string) => { ed.current?.focus(); document.execCommand(c); };
  const tool = "grid size-5 place-items-center rounded text-grey-500 hover:bg-grey-50 hover:text-grey-900 [&_svg]:size-4";
  if (isPending || !data) return <div className="grid gap-3 p-6"><Shimmer className="h-12" /><Shimmer className="h-72" /></div>;
  return (
    <div className="flex flex-col gap-8 px-5 py-6">
      <PanelHead logo={<Logo name={data.companyName} url={data.url} />} title={data.jobTitle} company={data.companyName} url={data.url} onClose={onClose} />
      <div className="flex flex-col gap-6">
        <div ref={ed} contentEditable suppressContentEditableWarning aria-label="Cover letter" role="textbox" aria-multiline
          className="ts-sm min-h-[200px] whitespace-pre-wrap text-grey-900 outline-none" />
        <div className="flex items-center gap-3 border-t border-grey-100 pt-4" role="toolbar" aria-label="Formatting">
          <div className="flex gap-2"><button type="button" aria-label="Bold" data-tip="Bold" className={tool} onClick={() => cmd("bold")}><I.Bold /></button><button type="button" aria-label="Italic" data-tip="Italic" className={tool} onClick={() => cmd("italic")}><I.Italic /></button><button type="button" aria-label="Underline" data-tip="Underline" className={tool} onClick={() => cmd("underline")}><I.Underline /></button></div>
          <span className="h-4 w-px bg-grey-100" />
          <div className="flex gap-2"><button type="button" aria-label="Align left" data-tip="Align left" className={tool} onClick={() => cmd("justifyLeft")}><I.AlignLeft /></button><button type="button" aria-label="Align centre" data-tip="Align centre" className={tool} onClick={() => cmd("justifyCenter")}><I.AlignCenter /></button><button type="button" aria-label="Align right" data-tip="Align right" className={tool} onClick={() => cmd("justifyRight")}><I.AlignRight /></button></div>
          <span className="h-4 w-px bg-grey-100" />
          <button type="button" aria-label="Link" data-tip="Link" className={tool} onClick={() => { const u = prompt("Link to"); if (u) { ed.current?.focus(); document.execCommand("createLink", false, u); } }}><I.Link2 /></button>
          <div className="ml-auto flex gap-2"><button type="button" aria-label="Undo" data-tip="Undo" className={tool} onClick={() => cmd("undo")}><I.Undo /></button><button type="button" aria-label="Redo" data-tip="Redo" className={tool} onClick={() => cmd("redo")}><I.Redo /></button></div>
        </div>
      </div>
      <div className="flex flex-col gap-2" data-tip="Coming soon">
        <div className="ts-sm flex h-9 items-center gap-2 rounded-[10px] bg-purple-50 px-3 text-purple-500 opacity-60"><I.Sparkles className="size-[18px]" />Improve with AI<span className="ts-xs ml-auto text-purple-300">Soon</span></div>
        <div className="flex flex-wrap gap-2">{["Shorten", "Make it more formal", "Custom…"].map((t) =>
          <span key={t} className="ts-sm inline-flex h-[29px] items-center rounded-[8px] border-[0.66px] border-grey-100 bg-grey-25 px-2 text-grey-300">{t}</span>)}</div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <Btn variant="outline" size="sm" onClick={() => navigator.clipboard?.writeText(ed.current?.innerText ?? "").then(() => toast("Copied"))}><I.Copy2 />Copy</Btn>
        <Btn variant="danger" size="sm" onClick={() => del.mutate()}><I.Delete2 />Delete</Btn>
      </div>
    </div>
  );
}
function Letters({ letters, openId, onOpen }: { letters: CoverLetter[]; openId: string | null; onOpen: (id: string) => void }) {
  const C = "grid grid-cols-[38px_minmax(240px,1fr)_180px_150px] items-center";
  const tone = { ready: <span className="ts-sm text-grey-800">Ready</span>, processing: <span className="ts-sm text-purple-400">Writing…</span>, failed: <span className="ts-sm text-red-600">Failed</span> };
  return (
    <div className="overflow-x-auto"><div className="min-w-[680px]">
      <TableHead className={C}><Check header label="Select all" checked={false} onChange={() => {}} /><span className="px-3">Company</span><span className="px-3 text-right">Status</span><span className="px-3 text-right">Created</span></TableHead>
      {letters.map((l) => (
        <div key={l.id} role="button" tabIndex={0} onClick={() => onOpen(l.id)} onKeyDown={(e) => e.key === "Enter" && onOpen(l.id)}
          className={cn(C, "h-[72px] cursor-pointer border-b border-grey-50 px-2 hover:bg-grey-25", openId === l.id && "bg-grey-25")}>
          <Check label={`Select ${l.jobTitle}`} checked={false} onChange={() => {}} />
          <div className="flex min-w-0 items-center gap-3 px-3"><Logo name={l.companyName} url={l.url} /><JobTitle title={l.jobTitle} company={l.companyName} /></div>
          <span className="px-3 text-right">{tone[l.status]}</span>
          <span className="ts-sm px-3 text-right text-grey-400">{ago(l.createdAt)}</span>
        </div>
      ))}
    </div></div>
  );
}

// ---------- page
export default function Applications() {
  const [p, setP] = useSearchParams();
  const tab = (p.get("tab") === "letters" ? "letters" : "applications") as Tab;
  const layout = (p.get("view") === "board" ? "board" : "list") as Layout;
  const status = p.get("status") as AppStatus | null;
  const reply = p.get("reply") as ResponseStatus | null;
  const search = p.get("search") ?? "";
  const openId = p.get("id");
  const clearFilters = () => setP((q) => { q.delete("status"); q.delete("reply"); return q; }, { replace: true });
  const set = (k: string, v: string | null) => setP((q) => { v ? q.set(k, v) : q.delete(k); if (k === "tab") q.delete("id"); return q; }, { replace: true });

  const jobs = useAllJobs();
  const letters = useQuery({ queryKey: ["letters", search], queryFn: () => api.letters({ page: 1, limit: 100, search: tab === "letters" ? search : undefined }) });
  const all = jobs.data?.data ?? [];
  const apps = useMemo(() => {
    const n = search.trim().toLowerCase();
    return all.filter((a) => (!status || a.status === status || (status === "blocked" && needsYou(a.status)) || (status === "processing" && ["started", "queued", "processing"].includes(a.status)))
      && (!reply || a.responseStatus === reply || (reply === "interviewing" && ["offer", "offer_accepted"].includes(a.responseStatus)))
      && (!n || `${a.jobTitle} ${a.companyName}`.toLowerCase().includes(n)))
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [all, status, reply, search]);
  const open = tab === "applications" ? all.find((a) => a.id === openId) ?? null : null;
  const loading = tab === "applications" ? jobs.isPending : letters.isPending;
  const rows = tab === "applications" ? apps.length : letters.data?.data.length ?? 0;

  return (
    <div className="flex min-h-full">
      <div className="min-w-0 flex-1">
        <Page title="Applications" action={<ApplyButton />}>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs value={tab} onChange={(v) => set("tab", v === "letters" ? "letters" : null)} tabs={[
                { value: "applications", label: "Applications", count: jobs.data?.total },
                { value: "letters", label: "Cover letters", count: letters.data?.total },
              ]} />
              <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
                <SearchBox key={tab} value={search} onChange={(v) => set("search", v || null)} placeholder="Search for companies…" always={tab === "letters"} />
                {tab === "applications" && <>
                  <ViewSwitch value={layout} onChange={(v) => set("view", v === "board" ? "board" : null)} options={[{ value: "list", label: "List", icon: <I.ListView /> }, { value: "board", label: "Board", icon: <I.BoardView /> }]} />
                  <FilterMenu status={status} reply={reply} onStatus={(s) => set("status", s)} onReply={(r) => set("reply", r)} onClear={clearFilters} />
                </>}
              </div>
            </div>

            {tab === "applications" && (status || reply) && (
              <div className="-mt-1 flex flex-wrap items-center gap-2" aria-label="Active filters">
                {status && <FilterChip label="Status" onRemove={() => set("status", null)}><span className={cn("flex [&_svg]:size-4", TONE_TEXT[APP_STATUS[status].tone])}>{APP_STATUS[status].icon}</span>{APP_STATUS[status].label}</FilterChip>}
                {reply && <FilterChip label="Reply" onRemove={() => set("reply", null)}><Square color={REPLY[reply].color} />{REPLY[reply].label}</FilterChip>}
                <button type="button" onClick={clearFilters} className="ts-sm h-7 rounded-[8px] px-2 text-grey-500 transition-colors hover:bg-grey-25 hover:text-grey-900">Clear all</button>
              </div>
            )}

            {loading ? <div className="grid gap-2"><Shimmer className="h-11" />{[0, 1, 2, 3, 4].map((i) => <Shimmer key={i} className="h-[71px]" />)}</div>
              : !rows ? (
                tab === "letters"
                  ? <EmptyState art={search ? "pending" : "deliver"} title={search ? "No letters match that search" : "No cover letters yet"}
                      body={search ? "Try a company name or a role." : "Iris writes one for any application that asks for it. They land here so you can edit and reuse them."}
                      action={search ? <Btn variant="outline" size="md" onClick={() => set("search", null)}>Clear search</Btn> : undefined} />
                  : <EmptyState art={status || reply || search ? "pending" : "send"} title={status || reply || search ? "Nothing matches those filters" : "No applications yet"}
                      body={status || reply || search ? "Clear a filter or two to see more." : "Paste a job link, or let Autopilot find roles for you. Everything Iris sends shows up here."}
                      action={status || reply || search ? <Btn variant="outline" size="md" onClick={() => setP({ tab }, { replace: true })}>Clear filters</Btn> : <ApplyButton />} />
              ) : tab === "letters" ? <Letters letters={letters.data!.data} openId={openId} onOpen={(id) => set("id", id)} />
              : layout === "board" ? <Board apps={apps} openId={openId} onOpen={(id) => set("id", id)} />
              : <List apps={apps} openId={openId} onOpen={(id) => set("id", id)} />}
            {!!rows && <Footer shown={rows} total={tab === "applications" ? apps.length : letters.data?.total ?? rows} />}
          </div>
        </Page>
      </div>
      <SidePanel open={!!openId} label={tab === "letters" ? "Cover letter" : "Application details"}>
        {tab === "letters" && openId ? <LetterPanel key={openId} id={openId} onClose={() => set("id", null)} />
          : open ? <JobPanel key={open.id} app={open} onClose={() => set("id", null)} /> : null}
      </SidePanel>
    </div>
  );
}

