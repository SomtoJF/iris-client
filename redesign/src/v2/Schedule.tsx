// Figma: Frame 2147226787 (Schedule). The file reuses the Inbox tabs and mail panel here as placeholders;
// this screen gets its own tabs and an interview panel built from the job panel pattern (see FIGMA-NOTES.md).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { api, type Interview } from "@/lib/api";
import { useInterviews } from "@/pages/app/Interviews";
import { useRefreshInbox } from "./Inbox";
import {
  Btn, Chip, cn, Detail, EmptyState, IconBtn, interviewFormat, JobTitle, Logo, Page, PanelHead, PanelSection, Pill, Rule, Shimmer, SidePanel, Square, Tabs, TableHead, ViewSwitch, Menu, MenuItem, LinkPill, 
} from "./ui";
import * as I from "./icons";
import { Related, useRelated } from "./related";

type Tab = "all" | "upcoming" | "past";
type Layout = "calendar" | "list";
const FORMAT = { video: { label: "Online meeting", icon: <I.LinkIcon /> }, phone: { label: "Phone", icon: <I.Phone /> }, onsite: { label: "In person", icon: <I.Building /> } } as const;
const OUTCOME = { passed: { label: "Moved forward", tone: "green" }, rejected: { label: "Not moving forward", tone: "red" }, waiting: { label: "Waiting to hear", tone: "grey" } } as const;
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const time = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
const longDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
const isLink = (s: string) => /^(https?:\/\/)?[\w-]+\.[\w.-]+\//.test(s);
const upcoming = (iv: Interview) => +new Date(iv.startsAt) + iv.durationMins * 6e4 > Date.now() && iv.status !== "cancelled";

function ics(iv: Interview) {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const s = new Date(iv.startsAt), e = new Date(+s + iv.durationMins * 6e4);
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Iris//EN", "BEGIN:VEVENT", `UID:${iv.id}@iris`, `DTSTART:${f(s)}`, `DTEND:${f(e)}`,
    `SUMMARY:${iv.stage} · ${iv.companyName}`, `LOCATION:${iv.location}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" })); a.download = `${iv.companyName}-${iv.stage}.ics`.replace(/\s+/g, "-"); a.click();
}

function InterviewPanel({ iv, onClose }: { iv: Interview; onClose: () => void }) {
  const qc = useQueryClient();
  const prep = useQuery({ queryKey: ["prep", iv.id], queryFn: () => api.prep(iv.id) });
  const patch = useMutation({ mutationFn: (b: Partial<Interview>) => api.patchInterview(iv.id, b), onSuccess: () => qc.invalidateQueries({ queryKey: ["interviews"] }) });
  const del = useMutation({ mutationFn: () => api.deleteInterview(iv.id), onSuccess: () => { qc.invalidateQueries({ queryKey: ["interviews"] }); toast("Interview removed"); onClose(); } });
  const f = interviewFormat(iv);
  const past = !upcoming(iv);
  // The email that booked it: the newest interview email from the same application, else the newest one.
  const { mails } = useRelated({ jobId: iv.jobId });
  const invite = mails.find((m) => m.kind === "interview") ?? mails[0];
  return (
    <div className="flex flex-col gap-8 px-5 py-6">
      <PanelHead logo={<Logo name={iv.companyName} url={iv.url} />} title={iv.stage} company={iv.companyName} url={iv.url} onClose={onClose}>
        <Chip icon={f.icon}>{f.label}</Chip>
        <Chip icon={<I.Clock />}>{iv.durationMins} min</Chip>
        <Chip icon={<I.CalendarMonth />}>{longDate(iv.startsAt)}</Chip>
      </PanelHead>
      <PanelSection title="Details">
        <div className="grid gap-2">
          <Detail icon={<I.History />} label="When"><span className="text-grey-800">{time(iv.startsAt)}, {longDate(iv.startsAt)}</span></Detail>
          <Detail icon={<I.Location />} label="Where">
            {isLink(iv.location)
              ? <LinkPill href={iv.location}>{iv.location}</LinkPill>
              : <span className="text-grey-800">{iv.location}</span>}
          </Detail>
          {!!iv.interviewers.length && <Detail icon={<I.Group />} label="With"><span className="text-grey-800">{iv.interviewers.map((p) => `${p.name} (${p.title})`).join(", ")}</span></Detail>}
          {past && (
            <Detail icon={<I.SemicircleDash />} label="Outcome">
              <Menu className="w-[220px]" trigger={({ toggle }) => (
                <button type="button" onClick={toggle} className="rounded-[6px] hover:opacity-80">
                  {iv.outcome ? <Pill tone={OUTCOME[iv.outcome].tone}>{OUTCOME[iv.outcome].label}</Pill> : <span className="text-grey-400 underline decoration-dotted underline-offset-4">Set outcome</span>}
                </button>
              )}>
                {(close) => <>{(Object.keys(OUTCOME) as (keyof typeof OUTCOME)[]).map((o) => <MenuItem key={o} active={iv.outcome === o} onClick={() => { close(); patch.mutate({ outcome: o }); }}>{OUTCOME[o].label}</MenuItem>)}</>}
              </Menu>
            </Detail>
          )}
          <Detail icon={<I.Inbox />} label="Found in">
            {iv.source === "inbox" && invite
              ? <Link to={`/inbox?id=${invite.id}`} className="block min-w-0 truncate text-grey-800 underline decoration-grey-300 decoration-dotted decoration-[1.5px] underline-offset-[5px] hover:decoration-grey-900">{invite.subject}</Link>
              : <span className="text-grey-300">{iv.source === "inbox" ? "Your inbox" : "Added by you"}</span>}
          </Detail>
        </div>
      </PanelSection>
      <Related jobId={iv.jobId} from="interview" exclude={[iv.id, invite?.id ?? ""]} />
      <Rule />
      {prep.isPending ? <Shimmer className="h-40" /> : prep.data && <>
        <PanelSection title="About the role"><p className="ts-sm text-grey-500">{prep.data.about}</p></PanelSection>
        <PanelSection title="What you told them">
          <ul className="grid gap-2">{prep.data.claims.map((c, i) => <li key={i} className="ts-sm flex gap-2 text-grey-500"><I.CheckFill className="mt-0.5 size-4 shrink-0 text-green-600" />{c}</li>)}</ul>
        </PanelSection>
        <PanelSection title="Likely questions">
          <ul className="grid gap-2">{prep.data.questions.map((c, i) => <li key={i} className="ts-sm flex gap-2 text-grey-500"><I.Bulb className="mt-0.5 size-4 shrink-0 text-grey-400" />{c}</li>)}</ul>
        </PanelSection>
      </>}
      <Rule />
      <div className="flex items-center justify-between gap-3">
        <Btn variant="outline" onClick={() => ics(iv)}><I.CalendarAdd />Add to calendar</Btn>
        <Btn variant="danger" size="sm" onClick={() => del.mutate()}><I.Delete2 />Delete</Btn>
      </div>
    </div>
  );
}

function Month({ month, items, openId, onOpen }: { month: Date; items: Interview[]; openId: string | null; onOpen: (id: string) => void }) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
  const weeks = Math.ceil((((first.getDay() + 6) % 7) + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7);
  const today = new Date();
  return (
    <div className="overflow-x-auto"><div className="min-w-[620px] overflow-hidden rounded-[10px] border border-grey-50">
      <div className="ts-sm grid grid-cols-7 bg-grey-50 text-grey-500">{DAYS.map((d) => <div key={d} className="flex h-11 items-center px-3">{d}</div>)}</div>
      <div className="grid grid-cols-7">
        {Array.from({ length: weeks * 7 }, (_, i) => {
          const d = new Date(start); d.setDate(start.getDate() + i);
          const inMonth = d.getMonth() === month.getMonth();
          const isToday = sameDay(d, today);
          const day = items.filter((iv) => sameDay(new Date(iv.startsAt), d));
          return (
            <div key={i} className={cn("flex min-h-[150px] flex-col justify-between border-grey-50 p-3 xl:min-h-[183px]", i % 7 !== 6 && "border-r", i < (weeks - 1) * 7 && "border-b")}>
              <span className={cn("ts-sm flex items-center gap-2 tabular-nums", isToday ? "font-semibold text-grey-900" : inMonth ? "text-grey-500" : "text-grey-300")}>
                {isToday && <Square color="var(--color-purple-400)" />}{String(d.getDate()).padStart(2, "0")}
              </span>
              {!!day.length && (
                <div className="flex flex-wrap gap-1">
                  {day.slice(0, 3).map((iv) => (
                    <button key={iv.id} type="button" onClick={() => onOpen(iv.id)} data-tip={`${time(iv.startsAt)} · ${iv.stage} · ${iv.companyName}`}
                      className={cn("rounded-[9px] transition-transform hover:-translate-y-px", openId === iv.id && "ring-2 ring-purple-300 ring-offset-1")}>
                      <Logo name={iv.companyName} url={iv.url} />
                    </button>
                  ))}
                  {day.length > 3 && <span className="ts-xs grid size-8 place-items-center rounded-[8px] bg-grey-50 text-grey-500">+{day.length - 3}</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div></div>
  );
}

function List({ items, openId, onOpen }: { items: Interview[]; openId: string | null; onOpen: (id: string) => void }) {
  const C = "grid grid-cols-[minmax(240px,1fr)_160px_170px_150px] items-center";
  return (
    <div className="overflow-x-auto"><div className="min-w-[720px]">
      <TableHead className={C}><span className="px-3">Interview</span><span className="px-3 text-right">Format</span><span className="px-3 text-right">When</span><span className="px-3 text-right">Outcome</span></TableHead>
      {items.map((iv) => (
        <div key={iv.id} role="button" tabIndex={0} onClick={() => onOpen(iv.id)} onKeyDown={(e) => e.key === "Enter" && onOpen(iv.id)}
          className={cn(C, "h-[72px] cursor-pointer border-b border-grey-50 px-2 hover:bg-grey-25", openId === iv.id && "bg-grey-25")}>
          <div className="flex min-w-0 items-center gap-3 px-3"><Logo name={iv.companyName} url={iv.url} /><JobTitle title={iv.stage} company={iv.companyName} /></div>
          <span className="ts-sm flex items-center justify-end gap-2 px-3 text-grey-800 [&_svg]:size-4 [&_svg]:text-grey-400">{interviewFormat(iv).icon}{interviewFormat(iv).label}</span>
          <span className="ts-sm px-3 text-right text-grey-800">{longDate(iv.startsAt)}, {time(iv.startsAt)}</span>
          <span className="flex justify-end px-3">{iv.outcome ? <Pill tone={OUTCOME[iv.outcome].tone}>{OUTCOME[iv.outcome].label}</Pill> : <span className="ts-sm text-grey-300">{upcoming(iv) ? "Upcoming" : "Not set"}</span>}</span>
        </div>
      ))}
    </div></div>
  );
}

export default function Schedule() {
  const { data, isPending } = useInterviews();
  const sync = useRefreshInbox();
  const [p, setP] = useSearchParams();
  const [tab, setTab] = useState<Tab>("all");
  const [layout, setLayout] = useState<Layout>("calendar");
  const [format, setFormat] = useState<Interview["format"] | null>(null);
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const openId = p.get("id");
  const setOpen = (id: string | null) => setP((x) => { id ? x.set("id", id) : x.delete("id"); return x; }, { replace: true });

  const all = data ?? [];
  const items = useMemo(() => all
    .filter((iv) => (tab === "all" || (tab === "upcoming") === upcoming(iv)) && (!format || iv.format === format))
    .sort((a, b) => tab === "past" ? +new Date(b.startsAt) - +new Date(a.startsAt) : +new Date(a.startsAt) - +new Date(b.startsAt)), [all, tab, format]);
  const open = all.find((iv) => iv.id === openId) ?? null;
  const step = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));

  return (
    <div className="flex min-h-full">
      <div className="min-w-0 flex-1">
        <Page title="Schedule" action={<Btn variant="outline" size="md" onClick={() => sync.mutate()} disabled={sync.isPending}><I.Refresh3 className={cn(sync.isPending && "animate-spin")} />Refresh</Btn>}>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs value={tab} onChange={setTab} tabs={[
                { value: "all", label: "All", count: all.length }, { value: "upcoming", label: "Upcoming", count: all.filter(upcoming).length }, { value: "past", label: "Past", count: all.filter((iv) => !upcoming(iv)).length },
              ]} />
              <div className="flex items-center gap-2">
                {layout === "calendar" && (
                  <div className="flex h-[38px] items-center gap-1 rounded-[10px] border border-grey-100 px-1">
                    <IconBtn label="Previous month" onClick={() => step(-1)}><I.Left /></IconBtn>
                    <button type="button" onClick={() => { const d = new Date(); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); }} className="ts-sm min-w-[120px] px-1 text-center text-grey-900">
                      {month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
                    </button>
                    <IconBtn label="Next month" onClick={() => step(1)}><I.Right /></IconBtn>
                  </div>
                )}
                <ViewSwitch value={layout} onChange={setLayout} options={[{ value: "calendar", label: "Calendar", icon: <I.CalendarView /> }, { value: "list", label: "List", icon: <I.ListView /> }]} />
                <Menu align="end" className="w-[200px]" trigger={({ toggle }) => (
                  <button type="button" onClick={toggle} className={cn("ts-sm flex h-[38px] items-center gap-1.5 rounded-[10px] border border-grey-100 px-3 text-grey-600 hover:bg-grey-25 [&_svg]:size-4 [&_svg]:text-grey-500", format && "bg-grey-50")}>
                    <I.Filter />{format ? FORMAT[format].label : "Filter"}<I.Down />
                  </button>
                )}>
                  {(close) => <>{(Object.keys(FORMAT) as Interview["format"][]).map((f) => <MenuItem key={f} active={format === f} icon={FORMAT[f].icon} onClick={() => { setFormat(format === f ? null : f); close(); }}>{FORMAT[f].label}</MenuItem>)}</>}
                </Menu>
              </div>
            </div>
            {isPending ? <Shimmer className="h-[600px]" />
              : !all.length ? <EmptyState art="user" title="No interviews yet" body="When an invite lands in your inbox, Iris adds it here with a prep sheet."
                  action={<Link to="/inbox"><Btn variant="outline" size="md"><I.Inbox />Open inbox</Btn></Link>} />
              : layout === "calendar" ? <Month month={month} items={items} openId={openId} onOpen={setOpen} />
              : items.length ? <List items={items} openId={openId} onOpen={setOpen} />
              : <EmptyState art="pending" title={tab === "upcoming" ? "Nothing coming up" : tab === "past" ? "No past interviews" : "Nothing here"}
                  body="Try another month or tab." action={tab !== "all" ? <Btn variant="outline" size="md" onClick={() => setTab("all")}>See all</Btn> : undefined} />}
          </div>
        </Page>
      </div>
      <SidePanel open={!!open} label="Interview">{open && <InterviewPanel key={open.id} iv={open} onClose={() => setOpen(null)} />}</SidePanel>
    </div>
  );
}
