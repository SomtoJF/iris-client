// Figma: Frame 2147226760 (Inbox) + its mail panel ("cover letter sidebar" in the file).
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { api, type MailKind, type MailMessage } from "@/lib/api";
import { useInbox } from "@/pages/app/Inbox";
import { useHasPlan, useUpgrade } from "@/components/billing";
import {
  ago, Btn, Check, Chip, cn, dayGroup, EmptyState, Footer, GroupRow, Logo, MAIL, Page, PanelHead, Pill, Rule, Shimmer, SidePanel, Square, Tabs, ToolButton, groupBy, Menu, MenuItem,
} from "./ui";
import * as I from "./icons";
import { Related } from "./related";

type Tab = "all" | "action" | "interviews" | "offers";
const inTab = (m: MailMessage, t: Tab) =>
  t === "all" || (t === "action" ? !!m.needsReply || !m.reviewed : t === "interviews" ? m.kind === "interview" || m.kind === "assessment" : m.kind === "offer");
const unread = (m: MailMessage) => !m.reviewed;
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const COLS = "grid grid-cols-[38px_34px_200px_minmax(0,1fr)_180px_120px] items-center";

export function useRefreshInbox() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.syncInbox, onSuccess: (d) => { qc.setQueryData(["inbox"], d); qc.invalidateQueries({ queryKey: ["interviews"] }); toast("Up to date"); } });
}

function MailPanel({ m, onClose }: { m: MailMessage; onClose: () => void }) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["inbox"] });
  const wrong = useMutation({ mutationFn: () => api.patchMail(m.id, { wrong: true, reviewed: true }), onSuccess: () => { refresh(); toast("Thanks. Iris put your tracker back the way it was."); } });
  const del = useMutation({ mutationFn: () => api.deleteMail(m.id), onSuccess: () => { refresh(); toast("Removed from Iris. It's still in your mailbox."); onClose(); } });
  const k = MAIL[m.kind];
  return (
    <div className="flex flex-col gap-[22px] px-5 py-6">
      <PanelHead logo={<Logo name={m.companyName} url={m.url} />} title={m.from.name} company={m.from.email} onClose={onClose}>
        <Pill tone={k.tone} icon={k.icon}>{k.label}</Pill>
        <Chip icon={<I.CalendarMonth />}>{when(m.receivedAt)}</Chip>
      </PanelHead>
      <Rule />
      <div className="flex flex-col gap-6 rounded-[10px] bg-grey-25 p-3">
        <div className="ts-sm text-grey-900">{m.subject}</div>
        <p className="ts-sm whitespace-pre-line text-grey-500">{m.body}</p>
      </div>
      {m.effect && !m.wrong && <p className="ts-sm text-grey-500"><span className="text-grey-900">Iris:</span> {m.effect}</p>}
      {m.wrong && <p className="ts-sm text-grey-400">You marked this label as wrong.</p>}
      <Related jobId={m.jobId} from="mail" exclude={[m.id]} />
      <Rule />
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <a href={`mailto:${m.from.email}?subject=${encodeURIComponent("Re: " + m.subject)}`}><Btn variant="outline"><I.Mail />Reply in your mail</Btn></a>
          <Menu side="top" className="w-[230px]" trigger={({ toggle }) => (
            <Btn variant="outline" onClick={toggle}><I.Alert />Feedback</Btn>
          )}>
            {(close) => <>
              <MenuItem onClick={() => { close(); wrong.mutate(); }}>This label is wrong</MenuItem>
              <MenuItem onClick={() => { close(); del.mutate(); }}>Not about a job</MenuItem>
            </>}
          </Menu>
        </div>
        <Btn variant="danger" size="sm" onClick={() => del.mutate()}><I.Delete2 />Delete</Btn>
      </div>
    </div>
  );
}

/** Not connected yet: the same empty state, with the two providers as the next step. */
function Connect() {
  const qc = useQueryClient();
  const allowed = useHasPlan("pro");
  const upgrade = useUpgrade();
  const connect = useMutation({
    mutationFn: api.connectInbox,
    onSuccess: (d) => { qc.setQueryData(["inbox"], d); toast(`Connected ${d.connection?.email}. Iris is reading the last 60 days.`); },
  });
  const go = (p: "gmail" | "outlook") => (allowed ? connect.mutate(p) : upgrade({ need: "pro", why: "Inbox sync is on Pro. Iris reads replies from employers and keeps your tracker up to date on its own." }));
  return (
    <EmptyState art="open" title="Let Iris read the replies"
      body={<>Connect your email and Iris spots interview invites, rejections and offers, then updates your tracker for you. Read-only, and only emails from companies you applied to are kept.{!allowed && <span className="text-grey-400"> Included in Pro and Max.</span>}</>}
      action={<>
        <Btn variant="outline" size="md" disabled={connect.isPending} onClick={() => go("gmail")}><img src="/logos/gmail.svg" alt="" className="size-4" />Connect Gmail</Btn>
        <Btn variant="outline" size="md" disabled={connect.isPending} onClick={() => go("outlook")}><img src="/logos/outlook.svg" alt="" className="size-4" />Connect Outlook</Btn>
      </>} />
  );
}

export default function Inbox() {
  const qc = useQueryClient();
  const inbox = useInbox();
  const sync = useRefreshInbox();
  const [p, setP] = useSearchParams();
  const [tab, setTab] = useState<Tab>("all");
  const [kind, setKind] = useState<MailKind | null>(null);
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const openId = p.get("id");
  const setOpen = (id: string | null) => setP((x) => { id ? x.set("id", id) : x.delete("id"); return x; }, { replace: true });

  const msgs = useMemo(() => [...(inbox.data?.messages ?? [])].sort((a, b) => +new Date(b.receivedAt) - +new Date(a.receivedAt)), [inbox.data]);
  const rows = msgs.filter((m) => inTab(m, tab) && (!kind || m.kind === kind) && (!q || `${m.from.name} ${m.companyName} ${m.subject} ${m.snippet}`.toLowerCase().includes(q.toLowerCase())));
  const open = msgs.find((m) => m.id === openId) ?? null;
  const conn = inbox.data?.connection;
  function view(m: MailMessage) {
    setOpen(m.id);
    if (!m.reviewed && !m.needsReply) api.patchMail(m.id, { reviewed: true }).then(() => qc.invalidateQueries({ queryKey: ["inbox"] }));
  }

  return (
    <div className="flex min-h-full">
      <div className="min-w-0 flex-1">
        <Page title="Inbox" action={conn ? <Btn variant="outline" size="md" onClick={() => sync.mutate()} disabled={sync.isPending}><I.Refresh3 className={cn(sync.isPending && "animate-spin")} />Refresh</Btn> : undefined}>
          {inbox.isPending ? <div className="grid gap-2">{[0, 1, 2, 3, 4].map((i) => <Shimmer key={i} className="h-[51px]" />)}</div> : !conn ? (
            <Connect />
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Tabs value={tab} onChange={setTab} tabs={[
                  { value: "all", label: "All", count: msgs.length }, { value: "action", label: "Needs you", count: msgs.filter((m) => inTab(m, "action")).length },
                  { value: "interviews", label: "Interviews", count: msgs.filter((m) => inTab(m, "interviews")).length }, { value: "offers", label: "Offers", count: msgs.filter((m) => inTab(m, "offers")).length },
                ]} />
                <div className="flex items-center gap-2">
                  {searching
                    ? <label className="ts-sm flex h-[38px] w-[260px] items-center gap-2 rounded-[10px] border border-grey-100 px-3 text-grey-400 focus-within:border-grey-300 [&_svg]:size-5">
                        <I.Search /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => !q && setSearching(false)} placeholder="Search mail…" className="min-w-0 flex-1 bg-transparent text-grey-900 outline-none placeholder:text-grey-400" />
                      </label>
                    : <ToolButton label="Search" onClick={() => setSearching(true)}><I.Search /></ToolButton>}
                  <Menu align="end" className="w-[220px]" trigger={({ toggle }) => (
                    <button type="button" onClick={toggle} className={cn("ts-sm flex h-[38px] items-center gap-1.5 rounded-[10px] border border-grey-100 px-3 text-grey-600 hover:bg-grey-25 [&_svg]:size-4 [&_svg]:text-grey-500", kind && "bg-grey-50")}>
                      <I.Filter />{kind ? MAIL[kind].label : "Filter"}<I.Down />
                    </button>
                  )}>
                    {(close) => <>
                      {(Object.keys(MAIL) as MailKind[]).map((k) => <MenuItem key={k} active={kind === k} icon={MAIL[k].icon} tone={MAIL[k].tone} onClick={() => { setKind(kind === k ? null : k); close(); }}>{MAIL[k].label}</MenuItem>)}
                    </>}
                  </Menu>
                </div>
              </div>

              {!rows.length ? (
                msgs.length ? (
                  <EmptyState art="pending" title={q || kind ? "Nothing matches that" : "Nothing here"}
                    body={q || kind ? "Clear the search or filter to see every email." : tab === "action" ? "You're all caught up. Nothing needs a reply." : "Iris files emails here as companies get back to you."}
                    action={q || kind ? <Btn variant="outline" size="md" onClick={() => { setQ(""); setKind(null); }}>Clear</Btn> : tab !== "all" ? <Btn variant="outline" size="md" onClick={() => setTab("all")}>See all email</Btn> : undefined} />
                ) : (
                  <EmptyState art="pending" title="No replies yet"
                    body={`Connected to ${conn.email}. Iris checks every 15 minutes. Most companies reply within one to two weeks.`}
                    action={<Btn variant="outline" size="md" onClick={() => sync.mutate()} disabled={sync.isPending}><I.Refresh3 className={cn(sync.isPending && "animate-spin")} />Check now</Btn>} />
                )
              ) : (
                <div className="overflow-x-auto"><div className="min-w-[860px]">
                  {groupBy(rows, (m) => dayGroup(m.receivedAt)).map((g) => (
                    <div key={g.label}>
                      <GroupRow label={g.label} className="border-b border-grey-50" />
                      {g.items.map((m) => {
                        const k = MAIL[m.kind];
                        const bold = unread(m);
                        return (
                          <div key={m.id} role="button" tabIndex={0} onClick={() => view(m)} onKeyDown={(e) => e.key === "Enter" && view(m)}
                            className={cn(COLS, "h-[52px] cursor-pointer rounded-[10px] px-2 transition-colors hover:bg-grey-25", openId === m.id && "bg-grey-25")}>
                            <Check label={`Select ${m.subject}`} checked={picked.includes(m.id)} onChange={(v) => setPicked((x) => v ? [...x, m.id] : x.filter((i) => i !== m.id))} />
                            <span className="grid place-items-center">{bold && <Square color="var(--color-yellow-400)" />}</span>
                            <span className="flex min-w-0 items-center gap-2 px-3"><Logo name={m.companyName} url={m.url} size={20} />
                              <span className={cn("truncate", bold ? "ts-sm-bold text-grey-900" : "ts-sm text-grey-500")}>{m.from.name}</span></span>
                            <span className="flex min-w-0 items-center gap-2 px-3">
                              <span className={cn("shrink-0 truncate", bold ? "ts-sm-bold text-grey-900" : "ts-sm text-grey-500")}>{m.subject}</span>
                              <span className="ts-sm truncate text-grey-400">{m.snippet}</span>
                            </span>
                            <span className="flex justify-end px-3"><Pill tone={k.tone} icon={k.icon}>{k.label}</Pill></span>
                            <span className="ts-sm px-3 text-right text-grey-400">{ago(m.receivedAt)}</span>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div></div>
              )}
              {!!rows.length && <Footer shown={rows.length} total={rows.length} />}
            </div>
          )}
        </Page>
      </div>
      <SidePanel open={!!open} label="Email">{open && <MailPanel key={open.id} m={open} onClose={() => setOpen(null)} />}</SidePanel>
    </div>
  );
}
