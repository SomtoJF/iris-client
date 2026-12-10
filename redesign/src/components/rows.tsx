import { ArrowUpRight, Check, Eye, MonitorPlay } from "@/ui/icons";
import type { ReactNode } from "react";
import type { DiscoveredJob, JobApplication } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { RESPONSE, STATUS, StatusLabel } from "@/lib/status";
import { Button, cn, CompanyBadge, Dot } from "@/ui";

/** One application, as a row in the tracker. Shared by the app and the landing page preview. */
export function ApplicationRow({ app, selected, onOpen, leading, trailing, compact }:
  { app: JobApplication; selected?: boolean; onOpen?: () => void; leading?: ReactNode; trailing?: ReactNode; compact?: boolean }) {
  const resp = RESPONSE[app.responseStatus];
  return (
    <div onClick={onOpen} role={onOpen ? "button" : undefined} tabIndex={onOpen ? 0 : undefined}
      onKeyDown={(e) => { if (onOpen && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onOpen(); } }}
      className={cn("group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition-colors",
        compact ? "md:grid-cols-[auto_minmax(0,1fr)_116px_84px_auto]" : "md:grid-cols-[auto_minmax(0,1.6fr)_140px_150px_110px_auto]",
        onOpen && "cursor-pointer hover:bg-ink/[0.025]", selected && "bg-iris-soft/60 hover:bg-iris-soft/70")}>
      <div className="flex items-center gap-3">{leading}<CompanyBadge name={app.companyName} url={app.url} /></div>
      <div className="min-w-0">
        <div className="truncate text-[14px] text-ink">{app.jobTitle}</div>
        <div className="truncate text-[13px] text-ink/50">{app.companyName}</div>
      </div>
      <div className="hidden md:block"><StatusLabel status={app.status} /></div>
      {!compact && <div className="hidden items-center gap-2 text-[13.5px] text-ink/70 md:flex"><Dot color={resp.color} className="rounded-full" />{resp.label}</div>}
      <div className={cn("hidden text-[13px] tabular-nums text-ink/45 md:block", compact && "whitespace-nowrap text-right")}>{timeAgo(app.appliedAt ?? app.createdAt)}</div>
      <div className="flex items-center justify-end gap-1">
        <span className="md:hidden"><StatusLabel status={app.status} /></span>
        {trailing}
      </div>
    </div>
  );
}

export function ApplicationActionsHint({ app }: { app: JobApplication }) {
  if (app.status === "processing") return <span className="hidden items-center gap-1 text-[12.5px] text-iris-ink md:inline-flex"><MonitorPlay className="size-3.5" />Watch</span>;
  if (app.hasApplicationData) return <span className="hidden items-center gap-1 text-[12.5px] text-ink/45 opacity-0 transition-opacity group-hover:opacity-100 md:inline-flex"><Eye className="size-3.5" />Details</span>;
  return null;
}

/** A role found by search. */
export function JobRow({ job, onApply, applying, checked, leading }:
  { job: DiscoveredJob; onApply?: () => void; applying?: boolean; checked?: boolean; leading?: ReactNode }) {
  return (
    <div className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
      {leading ?? <span />}
      <CompanyBadge name={job.companyName} url={job.url} />
      <div className="min-w-0">
        <a href={job.url} target="_blank" rel="noreferrer" className="group/link inline-flex max-w-full items-center gap-1 text-[14px] text-ink hover:underline hover:decoration-ink/25 hover:underline-offset-4">
          <span className="truncate">{job.title}</span><ArrowUpRight className="size-3.5 shrink-0 text-ink/30 group-hover/link:text-ink/60" />
        </a>
        <div className="truncate text-[13px] text-ink/50">{job.companyName} · posted {timeAgo(job.datePosted)}</div>
      </div>
      {job.applied || checked ? (
        <span className="inline-flex h-8 items-center gap-1.5 px-2 text-[13.5px] text-ok"><Check className="size-4" />Applied</span>
      ) : (
        <Button size="sm" variant="quiet" onClick={onApply} loading={applying}>Apply</Button>
      )}
    </div>
  );
}

export const statusOrder = Object.keys(STATUS) as (keyof typeof STATUS)[];
