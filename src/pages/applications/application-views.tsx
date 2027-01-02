import dayjs from "@/lib/dayjs";
import { useState, type ReactNode } from "react";
import {
  Check,
  Chip,
  CompanyAvatar,
  GroupRow,
  JobTitle,
  LinkPill,
  Logo,
  Menu,
  MenuItem,
  MenuLabel,
  MenuRule,
  ReplyLabel,
  Square,
  StatusPill,
  TableHead,
} from "@/components/redesign/ui";
import * as I from "@/components/redesign/icons";
import type { JobApplication, ResponseStatus } from "@/services/job";
import { category, groupBy, hostOf } from "@/components/redesign/format";
import {
  APP_STATUS,
  getReplyStatus,
  REPLY,
} from "@/components/redesign/status";
import { cn } from "@/lib/utils";

import {
  canChangeReply,
  isActionable,
  WRITABLE_REPLIES,
  type JobStatus,
  type WritableReply,
} from "./application-status";

// The API can return pending but currently excludes it from status filters.
const FILTERABLE_STATUSES = (Object.keys(APP_STATUS) as JobStatus[]).filter(
  (value) => value !== "pending",
);

const COLS =
  "grid grid-cols-[38px_minmax(240px,1fr)_180px_180px_150px] items-center";

export function FilterMenu({
  status,
  reply,
  onStatus,
  onReply,
  onClear,
}: {
  status?: JobStatus;
  reply?: WritableReply;
  onStatus: (status?: JobStatus) => void;
  onReply: (reply?: WritableReply) => void;
  onClear: () => void;
}) {
  const count = Number(!!status) + Number(!!reply);
  return (
    <Menu
      align="end"
      className="w-[230px]"
      trigger={
        <button
          type="button"
          className={cn(
            "ts-sm flex h-[38px] items-center gap-1.5 rounded-[10px] border border-grey-100 px-3 text-grey-600 hover:bg-grey-25 [&_svg]:size-4 [&_svg]:text-grey-500",
            count > 0 && "bg-grey-50",
          )}
        >
          <I.Filter />
          Filter
          {count > 0 && (
            <span className="tabular-nums text-grey-400">{count}</span>
          )}
          <I.Down />
        </button>
      }
    >
      <>
        <MenuLabel>Status</MenuLabel>
        {FILTERABLE_STATUSES.map((value) => (
          <MenuItem
            key={value}
            active={status === value}
            icon={APP_STATUS[value].icon}
            tone={APP_STATUS[value].tone}
            onClick={() => onStatus(status === value ? undefined : value)}
          >
            {APP_STATUS[value].label}
          </MenuItem>
        ))}
        <MenuRule />
        <MenuLabel>Reply</MenuLabel>
        {WRITABLE_REPLIES.map((value) => (
          <MenuItem
            key={value}
            active={reply === value}
            icon={<Square color={REPLY[value].color} />}
            onClick={() => onReply(reply === value ? undefined : value)}
          >
            {REPLY[value].label}
          </MenuItem>
        ))}
        {count > 0 && (
          <>
            <MenuRule />
            <MenuItem onClick={onClear}>Clear filters</MenuItem>
          </>
        )}
      </>
    </Menu>
  );
}

export function ReplyMenu({
  app,
  saving,
  onChange,
}: {
  app: JobApplication;
  saving: boolean;
  onChange: (id: string, reply: WritableReply) => void;
}) {
  const disabled = saving || !canChangeReply(app.status);

  return (
    <Menu
      className="w-[210px]"
      disabled={disabled}
      trigger={
        <button
          type="button"
          aria-label={`Change reply for ${app.jobTitle}`}
          onClick={(event) => event.stopPropagation()}
          className="-mx-1 rounded-[6px] px-1 py-0.5 transition-colors enabled:hover:bg-grey-50 disabled:opacity-50"
        >
          <ReplyLabel reply={app.responseStatus} />
        </button>
      }
    >
      {WRITABLE_REPLIES.map((reply) => (
        <MenuItem
          key={reply}
          disabled={disabled}
          active={app.responseStatus === reply}
          icon={<Square color={REPLY[reply].color} />}
          onClick={() => onChange(app.id, reply)}
        >
          {REPLY[reply].label}
        </MenuItem>
      ))}
    </Menu>
  );
}

function ApplicationCompanyLogo({
  companyName,
  companyDomain,
}: Pick<JobApplication, "companyName" | "companyDomain">) {
  return companyDomain ? (
    <Logo name={companyName} domain={companyDomain} />
  ) : (
    <CompanyAvatar name={companyName} />
  );
}

type ViewsProps = {
  apps: JobApplication[];
  openId?: string;
  updatingReply: Set<string>;
  onOpen: (id: string) => void;
  onReplyChange: (id: string, reply: WritableReply) => void;
};

export function ApplicationList({
  apps,
  openId,
  updatingReply,
  onOpen,
  onReplyChange,
  selected,
  onSelect,
  actions,
}: ViewsProps & {
  selected: Set<string>;
  onSelect: (ids: string[], checked: boolean) => void;
  actions: ReactNode;
}) {
  const today = dayjs().startOf("day");
  const groups = groupBy(apps, (app) => {
    if (!app.createdAt) return "Earlier";
    const daysAgo = today.diff(dayjs(app.createdAt).startOf("day"), "day");
    if (daysAgo <= 0) return "Today";
    if (daysAgo === 1) return "Yesterday";
    return daysAgo < 7 ? "This week" : "Earlier";
  });
  const selectable = apps
    .filter((app) => isActionable(app.status))
    .map((app) => app.id);
  const allSelected =
    selectable.length > 0 && selectable.every((id) => selected.has(id));

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[820px]">
        <TableHead className={COLS}>
          {selectable.length > 0 ? (
            <Check
              header
              label="Select all eligible applications"
              checked={allSelected}
              indeterminate={
                !allSelected && selectable.some((id) => selected.has(id))
              }
              onChange={(checked) => onSelect(selectable, checked)}
            />
          ) : (
            <span />
          )}
          {selected.size ? (
            <div className="col-span-4 flex items-center gap-3 px-3 text-grey-900">
              {actions}
            </div>
          ) : (
            <>
              <span className="px-3">Company</span>
              <span className="px-3 text-right">Status</span>
              <span className="px-3 text-right">Reply</span>
              <span className="px-3 text-right">Added</span>
            </>
          )}
        </TableHead>
        {groups.map(({ label, items }) => {
          const ids = items
            .filter((app) => isActionable(app.status))
            .map((app) => app.id);
          const all = ids.length > 0 && ids.every((id) => selected.has(id));
          return (
            <div key={label}>
              {groups.length > 1 && (
                <GroupRow label={label} className="mt-px bg-grey-25">
                  {ids.length > 0 ? (
                    <Check
                      label={`Select eligible applications from ${label}`}
                      checked={all}
                      indeterminate={!all && ids.some((id) => selected.has(id))}
                      onChange={(checked) => onSelect(ids, checked)}
                    />
                  ) : (
                    <span className="w-[38px]" />
                  )}
                </GroupRow>
              )}
              {items.map((app) => (
                <div
                  key={app.id}
                  onClick={() => onOpen(app.id)}
                  className={cn(
                    COLS,
                    "h-[72px] cursor-pointer border-b border-grey-50 px-2 transition-colors hover:bg-grey-25",
                    openId === app.id && "bg-grey-25",
                  )}
                >
                  {isActionable(app.status) ? (
                    <Check
                      label={`Select ${app.jobTitle}`}
                      checked={selected.has(app.id)}
                      onChange={(checked) => onSelect([app.id], checked)}
                    />
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpen(app.id);
                    }}
                    className="flex min-w-0 items-center gap-3 px-3 text-left"
                  >
                    <ApplicationCompanyLogo
                      companyName={app.companyName}
                      companyDomain={app.companyDomain}
                    />
                    <JobTitle title={app.jobTitle} company={app.companyName} />
                  </button>
                  <span className="flex justify-end px-3">
                    <StatusPill status={app.status} />
                  </span>
                  <span
                    className="flex justify-end px-3"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <ReplyMenu
                      app={app}
                      saving={updatingReply.has(app.id)}
                      onChange={onReplyChange}
                    />
                  </span>
                  <span className="ts-sm px-3 text-right text-grey-400">
                    {app.createdAt && dayjs(app.createdAt).fromNow()}
                  </span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ApplicationBoard({
  apps,
  openId,
  updatingReply,
  onOpen,
  onReplyChange,
}: ViewsProps) {
  const [over, setOver] = useState<WritableReply>();
  const readOnlyColumns = (["offer", "offer_accepted"] as const).filter(
    (reply) => apps.some((app) => app.responseStatus === reply),
  );
  const columns: ResponseStatus[] = [...WRITABLE_REPLIES, ...readOnlyColumns];

  return (
    <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:-mx-10 sm:px-10">
      {columns.map((reply) => {
        const items = apps.filter(
          (app) => getReplyStatus(app.responseStatus) === reply,
        );
        const target = WRITABLE_REPLIES.find((value) => value === reply);
        return (
          <section
            key={reply}
            aria-label={REPLY[reply].label}
            onDragOver={
              target
                ? (event) => {
                    event.preventDefault();
                    setOver(target);
                  }
                : undefined
            }
            onDragLeave={
              target
                ? (event) => {
                    if (!(
                      event.relatedTarget instanceof Node &&
                      event.currentTarget.contains(event.relatedTarget)
                    ))
                      setOver(undefined);
                  }
                : undefined
            }
            onDrop={
              target
                ? (event) => {
                    event.preventDefault();
                    setOver(undefined);
                    const app = apps.find(
                      (item) =>
                        item.id === event.dataTransfer.getData("text/plain"),
                    );
                    if (
                      app &&
                      canChangeReply(app.status) &&
                      !updatingReply.has(app.id) &&
                      app.responseStatus !== target
                    )
                      onReplyChange(app.id, target);
                  }
                : undefined
            }
            className={cn(
              "flex w-[340px] shrink-0 flex-col gap-1 rounded-[12px] bg-grey-25 px-1.5 py-1 transition-shadow xl:w-[420px]",
              over === reply && "ring-2 ring-purple-200",
            )}
          >
            <header className="flex h-9 items-center gap-2 px-3">
              <ReplyLabel reply={reply} />
              <span className="ts-sm tabular-nums text-grey-400">
                {items.length}
              </span>
            </header>
            <div className="flex min-h-[120px] flex-col gap-[5px]">
              {items.map((app) => (
                <article
                  key={app.id}
                  draggable={canChangeReply(app.status) && !updatingReply.has(app.id)}
                  onDragStart={(event) => {
                    if (!event.currentTarget.draggable) {
                      event.preventDefault();
                      return;
                    }
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", app.id);
                  }}
                  onDragEnd={() => setOver(undefined)}
                  onClick={() => onOpen(app.id)}
                  className={cn(
                    "flex cursor-pointer flex-col gap-8 rounded-[10px] border bg-white p-4 transition-colors [&[draggable=true]]:active:cursor-grabbing",
                    openId === app.id
                      ? "border-grey-300"
                      : "border-grey-100 hover:border-grey-200",
                  )}
                >
                  <div className="flex flex-col gap-4">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpen(app.id);
                      }}
                      className="flex min-w-0 items-center gap-3 text-left"
                    >
                      <ApplicationCompanyLogo
                        companyName={app.companyName}
                        companyDomain={app.companyDomain}
                      />
                      <JobTitle
                        title={app.jobTitle}
                        company={app.companyName}
                        size="md"
                      />
                    </button>
                    <div className="flex flex-wrap gap-2">
                      <Chip icon={<I.Group />}>{category(app.jobTitle)}</Chip>
                      {hostOf(app.url) && <LinkPill href={app.url} />}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <StatusPill status={app.status} />
                    <span className="ts-sm flex items-center gap-2 text-grey-400">
                      <I.CalendarMonth className="size-[18px]" />
                      {app.createdAt && dayjs(app.createdAt).fromNow()}
                    </span>
                  </div>
                </article>
              ))}
              {items.length === 0 && target && (
                <p className="ts-sm px-3 py-6 text-center text-grey-300">
                  Drag a card here
                </p>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
