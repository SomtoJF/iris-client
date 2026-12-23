import dayjs from "@/lib/dayjs";
import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Btn,
  Chip,
  CompanyAvatar,
  Detail,
  LinkPill,
  Logo,
  PanelHead,
  PanelSection,
  PanelTabs,
  Shimmer,
  StatusPill,
} from "@/components/redesign/ui";
import * as I from "@/components/redesign/icons";
import { toast } from "@/hooks/toast";
import {
  fetchApplicationDetails,
  fetchJobApplicationData,
  type JobApplication,
} from "@/services/job";
import { useRealtimeEvents } from "@/context/RealTimeEventContext";
import { queryKeys } from "@/querykeyfactory";
import { getResumeDownloadUrl } from "@/services/resume";
import { category, hostOf } from "@/components/redesign/format";
import { getReplyStatus, REPLY } from "@/components/redesign/status";
import { cn } from "@/lib/utils";
import { ReplyMenu } from "./application-views";
import { isActionable, type WritableReply } from "./application-status";

function ApplicationActivity({ app }: { app: JobApplication }) {
  const reply = getReplyStatus(app.responseStatus);
  const events = [
    {
      at: app.createdAt,
      text: app.appliedUsingExtension
        ? "Added from the Chrome extension"
        : "Added to Iris",
    },
    app.appliedAt && { at: app.appliedAt, text: "Application submitted" },
    app.failureReason && {
      at: app.updatedAt,
      text: `Failed: ${app.failureReason}`,
    },
    app.haltReason && { at: app.updatedAt, text: `Paused: ${app.haltReason}` },
    app.cancellationReason && {
      at: app.updatedAt,
      text: `Cancelled: ${app.cancellationReason}`,
    },
    reply !== "none" && {
      at: app.updatedAt,
      text: `Reply marked as ${REPLY[reply].label.toLowerCase()}`,
    },
  ];
  return (
    <ol className="grid gap-3">
      {events.map(
        (event) =>
          event && (
            <li key={event.text} className="flex gap-3">
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-grey-200" />
              <div className="min-w-0">
                <div className="ts-sm text-grey-900">{event.text}</div>
                <div className="ts-xs text-grey-400">{event.at && dayjs(event.at).fromNow()}</div>
              </div>
            </li>
          ),
      )}
    </ol>
  );
}

export function JobPanel({
  app,
  savingReply,
  retrying,
  onClose,
  onResolve,
  onRetry,
  onLiveView,
  onCancel,
  onDelete,
  onReplyChange,
}: {
  app: JobApplication;
  savingReply: boolean;
  retrying: boolean;
  onClose: () => void;
  onResolve: () => void;
  onRetry: () => void;
  onLiveView: () => void;
  onCancel: () => void;
  onDelete: () => void;
  onReplyChange: (id: string, reply: WritableReply) => void;
}) {
  const [tab, setTab] = useState<"answers" | "letter" | "activity">("answers");
  const [downloading, setDownloading] = useState(false);
  const application = useApplicationDetails(app.id);
  const company = application?.company;
  const companyName = company?.name ?? app.companyName;
  const details = useQuery({
    queryKey: ["job-application-data", app.id],
    queryFn: () => fetchJobApplicationData(app.id),
    enabled: app.hasApplicationData,
  });
  const questions = details.data?.questions ?? [];
  const resume = application?.resume ?? details.data?.resume;
  const resumeName = resume?.displayName || resume?.fileName;
  const reason = app.failureReason || app.haltReason || app.cancellationReason;

  async function downloadResume() {
    if (!resume?.id || !resumeName) return;
    setDownloading(true);
    try {
      const link = document.createElement("a");
      link.href = await getResumeDownloadUrl(resume.id);
      link.download = resume.fileName;
      link.click();
    } catch {
      toast.error("Failed to download resume");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col gap-8 px-5 py-6">
      <PanelHead
        logo={
          company?.domain ? (
            <Logo name={companyName} domain={company.domain} />
          ) : (
            <CompanyAvatar name={companyName} />
          )
        }
        title={app.jobTitle}
        company={companyName}
        onClose={onClose}
      >
        <Chip icon={<I.Group />}>{category(app.jobTitle)}</Chip>
        {hostOf(app.url) && <LinkPill href={app.url} />}
      </PanelHead>
      <PanelSection title="Details">
        <div className="grid gap-2">
          <Detail icon={<I.SemicircleDash />} label="Status">
            <StatusPill status={app.status} />
          </Detail>
          <Detail icon={<I.Reply />} label="Reply">
            <ReplyMenu
              app={app}
              saving={savingReply}
              onChange={onReplyChange}
            />
          </Detail>
          <Detail icon={<I.CalendarMonth />} label="Added">
            <span className="text-grey-300">{app.createdAt && dayjs(app.createdAt).fromNow()}</span>
          </Detail>
          {resumeName && (
            <Detail icon={<I.Document2 />} label=" Resume">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="min-w-0 flex-1 truncate text-grey-800"
                  title={resumeName}
                >
                  {resumeName}
                </span>
                {resume?.id && (
                  <Btn
                    variant="outline"
                    size="sm"
                    disabled={downloading}
                    onClick={() => void downloadResume()}
                  >
                    Download
                  </Btn>
                )}
              </div>
            </Detail>
          )}
        </div>
      </PanelSection>
      {company?.description && (
        <PanelSection title="About the company">
          <p className="ts-sm text-grey-900">{company.description}</p>
        </PanelSection>
      )}
      {(app.status === "blocked" || isActionable(app.status)) && (
        <div
          className={cn(
            "flex items-center gap-3 rounded-[10px] p-3",
            app.status === "failed" ? "bg-red-50" : "bg-orange-50",
          )}
        >
          <span
            className={cn(
              "ts-sm flex-1",
              app.status === "failed" ? "text-red-600" : "text-orange-600",
            )}
          >
            {reason ||
              (app.status === "blocked"
                ? "This application needs your attention."
                : "You can retry this application.")}
          </span>
          {app.status === "blocked" ? (
            <Btn variant="raised" onClick={onResolve}>
              Answer
            </Btn>
          ) : (
            <Btn variant="raised" disabled={retrying} onClick={onRetry}>
              {retrying ? "Retrying…" : "Try again"}
            </Btn>
          )}
        </div>
      )}
      {app.status === "processing" && (
        <div className="flex flex-wrap gap-2">
          <Btn variant="outline" onClick={onLiveView}>
            Live view
          </Btn>
          <Btn variant="outline" onClick={onCancel}>
            Cancel application
          </Btn>
        </div>
      )}
      <div className="flex flex-col gap-4">
        <PanelTabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "answers", label: "Answers", count: questions.length },
            { value: "letter", label: "Cover letter" },
            { value: "activity", label: "Activity" },
          ]}
        />
        {tab === "activity" ? (
          <ApplicationActivity app={app} />
        ) : details.isLoading ? (
          <Shimmer className="h-24" />
        ) : details.isError ? (
          <div className="flex items-center justify-between gap-3" role="alert">
            <span className="ts-sm text-red-600">
              Failed to load application data.
            </span>
            <Btn
              variant="outline"
              size="sm"
              onClick={() => void details.refetch()}
            >
              Try again
            </Btn>
          </div>
        ) : tab === "letter" ? (
          <p className="ts-sm whitespace-pre-line text-grey-900">
            {details.data?.cover_letter || (
              <span className="text-grey-400">
                No cover letter was sent with this one.
              </span>
            )}
          </p>
        ) : questions.length ? (
          questions.map((question, i) => (
            <div key={i} className="grid gap-1">
              <div className="ts-sm text-grey-400">
                {question.question}
                {!question.is_optional && (
                  <span className="text-red-600">*</span>
                )}
              </div>
              <div className="ts-sm whitespace-pre-wrap text-grey-900">
                {question.answer || (
                  <span className="text-grey-300">Left blank</span>
                )}
              </div>
            </div>
          ))
        ) : (
          <p className="ts-sm text-grey-400">
            {app.hasApplicationData
              ? "This form had no questions."
              : "Answers show up here once Iris submits the form."}
          </p>
        )}
      </div>
      {isActionable(app.status) && (
        <div>
          <Btn
            variant="danger"
            size="sm"
            disabled={retrying}
            onClick={onDelete}
          >
            <I.Delete2 />
            Delete
          </Btn>
        </div>
      )}
    </div>
  );
}

function useApplicationDetails(id: string) {
  const queryClient = useQueryClient();
  const { addEventListener, isConnected } = useRealtimeEvents();
  const details = useQuery({
    queryKey: queryKeys.jobApplication.detail(id),
    queryFn: ({ signal }) => fetchApplicationDetails(id, signal),
  });

  const refresh = useCallback(async () => {
    const queryKey = queryKeys.jobApplication.detail(id);
    await queryClient.cancelQueries({ queryKey, exact: true });
    await queryClient.invalidateQueries({ queryKey, exact: true });
  }, [id, queryClient]);

  useEffect(() => {
    const onUpdate = (data: { id: string }) => {
      if (data?.id === id) void refresh();
    };
    const unsubscribeCompany = addEventListener(
      "APPLICATION_COMPANY_UPDATED",
      onUpdate,
    );
    const unsubscribeDetails = addEventListener(
      "APPLICATION_DETAILS_UPDATED",
      onUpdate,
    );
    return () => {
      unsubscribeCompany();
      unsubscribeDetails();
    };
  }, [addEventListener, id, refresh]);

  useEffect(() => {
    if (isConnected) void refresh();
  }, [isConnected, refresh]);

  return details.data;
}
