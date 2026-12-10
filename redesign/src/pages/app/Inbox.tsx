import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, CalendarDays, Check, CircleAlert, CircleCheck, CircleX, Lock, Mail, MessageSquareText, RotateCcw, Sparkles, Undo } from "@/ui/icons";
import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { api, type MailKind, type MailMessage } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { useHasPlan, useUpgrade } from "@/components/billing";
import { Button, Card, cn, CompanyBadge, Empty, Pill, Segmented, Sheet, SkeletonRows } from "@/ui";
import { PageBody, PageHeader } from "./AppShell";

type Tone = "blue" | "green" | "orange" | "red" | "violet" | "grey";
export const MAIL_KIND: Record<MailKind, { label: string; tone: Tone; icon: ReactNode }> = {
  interview: { label: "Interview", tone: "blue", icon: <CalendarDays /> },
  assessment: { label: "Assessment", tone: "violet", icon: <Sparkles /> },
  reply: { label: "Needs reply", tone: "orange", icon: <MessageSquareText /> },
  offer: { label: "Offer", tone: "green", icon: <CircleCheck /> },
  rejection: { label: "Rejection", tone: "red", icon: <CircleX /> },
  received: { label: "Received", tone: "grey", icon: <Check /> },
};
type Filter = "all" | "action" | "interviews" | "outcomes";
const inFilter = (m: MailMessage, f: Filter) =>
  f === "all" || (f === "action" ? !!m.needsReply || !m.reviewed : f === "interviews" ? m.kind === "interview" || m.kind === "assessment" : m.kind === "offer" || m.kind === "rejection");

export function useInbox(enabled = true) {
  return useQuery({ queryKey: ["inbox"], queryFn: api.inbox, enabled });
}

/** Gmail and Outlook buttons. Read-only access is the whole pitch, so the copy says exactly what Iris reads. */
export function ConnectInbox({ compact }: { compact?: boolean }) {
  const qc = useQueryClient();
  const allowed = useHasPlan("pro");
  const upgrade = useUpgrade();
  const connect = useMutation({
    mutationFn: api.connectInbox,
    onSuccess: (d) => { qc.setQueryData(["inbox"], d); toast.success(`Connected ${d.connection?.email}. Iris is reading the last 60 days.`); },
  });
  const go = (p: "gmail" | "outlook") => (allowed ? connect.mutate(p) : upgrade({ need: "pro", why: "Inbox sync is on Pro. Iris reads replies from employers and keeps your tracker up to date on its own." }));
  return (
    <div className={cn("grid gap-4", !compact && "mx-auto max-w-[440px] py-6 text-center")}>
      {!compact && (
        <>
          <span className="mx-auto grid size-11 place-items-center rounded-xl bg-iris-soft text-iris-ink [&_svg]:size-5"><Mail /></span>
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-0.015em]">Let Iris read the replies</h2>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-ink/55">Connect your email and Iris spots interview invites, rejections and offers from companies you applied to, then updates your tracker and calendar for you.</p>
          </div>
        </>
      )}
      <div className={cn("flex flex-wrap gap-2", !compact && "justify-center")}>
        <Button variant="outline" loading={connect.isPending && connect.variables === "gmail"} onClick={() => go("gmail")}><img src="/logos/gmail.svg" alt="" className="size-4" />Connect Gmail</Button>
        <Button variant="outline" loading={connect.isPending && connect.variables === "outlook"} onClick={() => go("outlook")}><img src="/logos/outlook.svg" alt="" className="size-4" />Connect Outlook</Button>
      </div>
      <ul className={cn("grid gap-1.5 text-[13px] text-ink/50", !compact && "mx-auto text-left")}>
        <li className="flex items-start gap-2"><Lock className="mt-[2px] size-3.5 shrink-0" />Read-only. Iris can't send, delete or move anything.</li>
        <li className="flex items-start gap-2"><Lock className="mt-[2px] size-3.5 shrink-0" />Only emails from companies you applied to are kept. Everything else is ignored.</li>
        <li className="flex items-start gap-2"><Lock className="mt-[2px] size-3.5 shrink-0" />Disconnect any time and Iris deletes what it read.</li>
      </ul>
      {!allowed && <p className="text-[12.5px] text-ink/45">Included in Pro and Max.</p>}
    </div>
  );
}

function MailRow({ m, onOpen }: { m: MailMessage; onOpen: () => void }) {
  const k = MAIL_KIND[m.kind];
  return (
    <li>
      <button type="button" onClick={onOpen} className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-ink/[0.025]">
        <div className="relative">
          <CompanyBadge name={m.companyName} url={m.url} size={32} />
          {!m.reviewed && <span className="absolute -left-1.5 top-0 size-2 rounded-full bg-iris ring-2 ring-card" aria-label="New" />}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className={cn("truncate text-[14px]", !m.reviewed && "font-medium")}>{m.from.name}</span>
            <span className="truncate text-[13px] text-ink/40">{m.companyName}{m.jobTitle ? ` · ${m.jobTitle}` : ""}</span>
          </div>
          <div className={cn("truncate text-[13.5px]", m.reviewed ? "text-ink/70" : "text-ink")}>{m.subject}</div>
          <div className="truncate text-[13px] text-ink/45">{m.snippet}</div>
          <div className={cn("mt-1.5 inline-flex items-center gap-1.5 text-[12.5px] [&_svg]:size-3.5", m.wrong ? "text-ink/40 line-through" : "text-ink/55")}>
            <Sparkles className="text-iris" />{m.effect}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="whitespace-nowrap text-[12.5px] tabular-nums text-ink/40">{timeAgo(m.receivedAt)}</span>
          <Pill tone={k.tone} icon={k.icon}>{k.label}</Pill>
        </div>
      </button>
    </li>
  );
}

function MailSheet({ m, onClose }: { m: MailMessage | null; onClose: () => void }) {
  const qc = useQueryClient();
  const patch = useMutation({
    mutationFn: (b: Parameters<typeof api.patchMail>[1]) => api.patchMail(m!.id, b),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inbox"] }); qc.invalidateQueries({ queryKey: ["jobs"] }); qc.invalidateQueries({ queryKey: ["interviews"] }); },
  });
  return (
    <Sheet open={!!m} onClose={onClose} title={m ? m.subject : ""} width={560}>
      {m && (
        <div className="grid gap-5 p-5">
          <div className="flex items-center gap-3">
            <CompanyBadge name={m.companyName} url={m.url} size={36} />
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-medium">{m.from.name} <span className="font-normal text-ink/45">&lt;{m.from.email}&gt;</span></div>
              <div className="text-[13px] text-ink/50">{new Date(m.receivedAt).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</div>
            </div>
            <Pill tone={MAIL_KIND[m.kind].tone} icon={MAIL_KIND[m.kind].icon}>{MAIL_KIND[m.kind].label}</Pill>
          </div>

          <div className={cn("rounded-xl border px-4 py-3", m.wrong ? "border-line bg-sunk/60" : "border-iris/25 bg-iris-soft/50")}>
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-[2px] size-4 shrink-0 text-iris" />
              <div className="min-w-0 flex-1 text-[13.5px]">
                <div className={cn(m.wrong ? "text-ink/45 line-through" : "text-ink")}>{m.effect}</div>
                <div className="mt-0.5 text-ink/50">{m.wrong ? "Undone. Iris won't treat emails like this the same way." : m.jobTitle ? <>Linked to <Link to="/applications" className="underline decoration-ink/20 underline-offset-2">{m.jobTitle} at {m.companyName}</Link></> : "Not linked to an application"}</div>
              </div>
              {m.wrong
                ? <Button size="sm" variant="ghost" onClick={() => patch.mutate({ wrong: false })}><RotateCcw />Redo</Button>
                : <Button size="sm" variant="ghost" onClick={() => { patch.mutate({ wrong: true, reviewed: true }); toast("Undone. Thanks, that helps Iris read these better."); }}><Undo />Not right</Button>}
            </div>
          </div>

          <div className="whitespace-pre-wrap rounded-xl bg-sunk/50 p-4 text-[14px] leading-[1.6] text-ink/75">{m.body}</div>

          <div className="flex flex-wrap gap-2">
            <a href={`mailto:${m.from.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className="inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-ink px-3 text-[13.5px] font-medium text-white"><Mail className="size-4" />Reply in your email</a>
            {(m.kind === "interview") && <Link to="/interviews" onClick={onClose} className="inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-line-2 px-3 text-[13.5px] font-medium"><CalendarDays className="size-4" />See interview</Link>}
            {m.needsReply && <Button variant="outline" onClick={() => { patch.mutate({ needsReply: false, reviewed: true }); toast.success("Marked as replied"); onClose(); }}><Check />I've replied</Button>}
            {!m.reviewed && !m.needsReply && <Button variant="outline" onClick={() => { patch.mutate({ reviewed: true }); onClose(); }}><Check />Looks right</Button>}
            {m.url && <a href={m.url} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 px-2 text-[13.5px] text-ink/55 hover:text-ink">Job posting<ArrowUpRight className="size-3.5" /></a>}
          </div>
        </div>
      )}
    </Sheet>
  );
}

export default function Inbox() {
  const qc = useQueryClient();
  const inbox = useInbox();
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>(null);
  const sync = useMutation({ mutationFn: api.syncInbox, onSuccess: (d) => { qc.setQueryData(["inbox"], d); toast.success("Up to date"); } });
  const disconnect = useMutation({ mutationFn: api.disconnectInbox, onSuccess: () => { qc.invalidateQueries({ queryKey: ["inbox"] }); toast.success("Disconnected. Iris deleted what it read."); } });
  const msgs = useMemo(() => [...(inbox.data?.messages ?? [])].sort((a, b) => +new Date(b.receivedAt) - +new Date(a.receivedAt)), [inbox.data]);
  const conn = inbox.data?.connection;
  const count = (f: Filter) => msgs.filter((m) => inFilter(m, f)).length;
  const rows = msgs.filter((m) => inFilter(m, filter));
  const current = msgs.find((m) => m.id === open) ?? null;

  return (
    <>
      <PageHeader title="Inbox" lead="Replies from companies you applied to. Iris reads them and updates everything else."
        actions={conn ? <Button variant="outline" loading={sync.isPending} onClick={() => sync.mutate()}><RotateCcw />Check now</Button> : undefined} />
      <PageBody className="grid gap-5">
        {inbox.isPending ? <Card><SkeletonRows rows={5} /></Card> : !conn ? (
          <Card className="p-6"><ConnectInbox /></Card>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-sunk/70 px-4 py-2.5 text-[13px] text-ink/60">
              <img src={`/logos/${conn.provider}.svg`} alt="" className="size-4" />
              <span><span className="text-ink">{conn.email}</span> · checked {timeAgo(conn.lastSyncAt)} · {conn.scanned ? `${conn.matched} of ${conn.scanned.toLocaleString()} emails were about your applications` : "reading your last 60 days"}</span>
              <button type="button" onClick={() => disconnect.mutate()} className="ml-auto text-ink/50 hover:text-bad">Disconnect</button>
            </div>
            <Segmented value={filter} onChange={setFilter} className="justify-self-start" options={([
              ["all", "All"], ["action", "Needs you"], ["interviews", "Interviews"], ["outcomes", "Offers and rejections"],
            ] as const).map(([v, l]) => ({ value: v, label: <>{l} <span className="tabular-nums text-ink/40">{count(v)}</span></> }))} />
            <Card className="overflow-hidden">
              {rows.length === 0 ? (
                <Empty icon={<Mail />} title={msgs.length ? "Nothing here" : "No replies yet"}
                  body={msgs.length ? undefined : "Iris checks every 15 minutes. Most companies reply within one to two weeks."} />
              ) : <ul className="divide-y divide-line">{rows.map((m) => <MailRow key={m.id} m={m} onOpen={() => { setOpen(m.id); if (!m.reviewed && !m.needsReply) api.patchMail(m.id, { reviewed: true }).then(() => qc.invalidateQueries({ queryKey: ["inbox"] })); }} />)}</ul>}
            </Card>
            <p className="flex items-center gap-2 text-[12.5px] text-ink/45"><CircleAlert className="size-3.5" />If Iris reads one wrong, open it and press “Not right”. Your tracker goes back to how it was.</p>
          </>
        )}
      </PageBody>
      <MailSheet m={current} onClose={() => setOpen(null)} />
    </>
  );
}
