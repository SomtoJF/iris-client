import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Btn, EmptyState, Page, ResponsivePanel, SearchBox, ViewSwitch } from "@/components/redesign/ui";
import { BoardView, ListView } from "@/components/redesign/icons";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useRealtimeEvents } from "@/context/RealTimeEventContext";
import { toast } from "@/hooks/toast";
import { queryKeys } from "@/querykeyfactory";
import {
  fetchAllJobApplications, retryJobApplication, cancelJobApplication, deleteJobApplication,
  patchJobApplication, type JobApplication, type FetchAllJobApplicationsResponse,
} from "@/services/job";
import { fetchResumes, type Resume } from "@/services/resume";
import { ResumeSelectionPopover } from "./ResumeSelectionPopover";
import UserActionDialog from "./UserActionDialog";
import ApplicationLiveViewDialog from "./ApplicationLiveViewDialog";
import CancelApplicationDialog from "./CancelApplicationDialog";
import { ApplicationBoard, ApplicationList, FilterMenu } from "@/pages/applications/application-views";
import { type JobStatus, type WritableReply } from "@/pages/applications/application-status";
import { JobPanel } from "@/pages/applications/job-panel";
import { APPLICATIONS_PAGE_SIZE, ResultsError, ResultsFooter, ResultsLoading, ResultsToolbar } from "@/pages/applications/components";


export default function OngoingApplicationsTab({ tabs, applyButton }: {
  tabs: ReactNode;
  applyButton: ReactNode;
}) {
  const [params, setParams] = useSearchParams();
  const view = params.get("view") === "board" ? "board" : "list";
  const [pageIndex, setPageIndex] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<JobStatus>();
  const [responseStatusFilter, setResponseStatusFilter] = useState<WritableReply>();
  const [updatingResponseStatusIds, setUpdatingResponseStatusIds] = useState<
    Set<string>
  >(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [retryingIds, setRetryingIds] = useState<Set<string>>(new Set());
  const [retryPopoverOpen, setRetryPopoverOpen] = useState(false);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [actionDialogJobId, setActionDialogJobId] = useState<string | null>(
    null,
  );
  const [openJob, setOpenJob] = useState<JobApplication>();
  const [liveViewJobId, setLiveViewJobId] = useState<string | null>(null);
  const [cancelDialogJobId, setCancelDialogJobId] = useState<string | null>(
    null,
  );
  const [isCancelling, setIsCancelling] = useState(false);
  const [deleteIds, setDeleteIds] = useState<string[] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { addEventListener } = useRealtimeEvents();
  const queryClient = useQueryClient();

  const { data: resumes = [], isLoading: resumesLoading } = useQuery<Resume[]>({
    queryKey: queryKeys.resume.all,
    queryFn: fetchResumes,
  });

  useEffect(() => {
    if (selectedResumeId && resumes.some((resume) => resume.id === selectedResumeId)) return;
    const activeResume = resumes.find((resume) => resume.isActive) ?? resumes[0];
    setSelectedResumeId(activeResume?.id ?? "");
  }, [resumes, selectedResumeId]);

  const queryKey = queryKeys.jobApplication.list({
    page: pageIndex + 1,
    limit: APPLICATIONS_PAGE_SIZE,
    search: activeSearch || undefined,
    status: statusFilter,
    responseStatus: responseStatusFilter,
  });

  const { data, isFetching, isPending, isError, refetch } = useQuery({
    queryKey,
    queryFn: () =>
      fetchAllJobApplications(
        pageIndex + 1,
        APPLICATIONS_PAGE_SIZE,
        activeSearch || undefined,
        statusFilter,
        responseStatusFilter,
      ),
  });

  const jobApplications = data?.data ?? [];
  const total = data?.total ?? 0;
  const currentJob = openJob ? jobApplications.find((job) => job.id === openJob.id) ?? openJob : undefined;

  useEffect(() => {
    if (!data || data.data.length || pageIndex === 0) return;
    setPageIndex(Math.max(0, Math.ceil(data.total / APPLICATIONS_PAGE_SIZE) - 1));
  }, [data, pageIndex]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActiveSearch(searchInput.trim());
      setPageIndex(0);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const patchJobs = useCallback((patch: (job: JobApplication) => JobApplication) => {
    queryClient.setQueriesData<FetchAllJobApplicationsResponse>({ queryKey: queryKeys.jobApplication.lists() }, (previous) => (
      previous && { ...previous, data: previous.data.map(patch) }
    ));
    setOpenJob((job) => job && patch(job));
  }, [queryClient]);

  useEffect(() => {
    function updateJob(id: string, changes: Partial<JobApplication>) {
      patchJobs((job) => job.id === id ? { ...job, ...changes } : job);
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobApplication.lists() });
    }

    const unsubscribe = [
      addEventListener("APPLICATION_SUCCESSFUL", (data) => {
        toast.success(`Successfully applied to ${data.jobTitle} at ${data.companyName}`);
        updateJob(data.id, { status: "applied" });
      }),
      addEventListener("APPLICATION_FAILED", (data) => {
        toast.error(`An application just failed for ${data.jobTitle} at ${data.companyName}`);
        updateJob(data.id, { status: "failed" });
      }),
      addEventListener("APPLICATION_DETAILS_UPDATED", (data) => {
        updateJob(data.id, {
          jobTitle: data.jobTitle,
          companyName: data.companyName,
          ...(data.status ? { status: data.status } : {}),
          updatedAt: data.updatedAt,
        });
      }),
      addEventListener("APPLICATION_COMPANY_UPDATED", () => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.jobApplication.lists() });
      }),
      addEventListener("APPLICATION_HALTED", (data) => {
        toast.info(`Application halted for ${data.jobTitle} at ${data.companyName} — truthful answers were not possible`);
        updateJob(data.id, { status: "halted" });
      }),
      addEventListener("USER_ACTION_REQUIRED", (data) => {
        toast.info(`Action required for ${data.job_title} at ${data.company_name}`);
        updateJob(data.application_id, { status: "blocked" });
        setActionDialogJobId(data.application_id);
      }),
      addEventListener("APPLICATION_CANCELLED", (data) => {
        toast.info(`Application for ${data.jobTitle} at ${data.companyName} was cancelled`);
        updateJob(data.id, { status: "cancelled" });
      }),
    ];
    return () => unsubscribe.forEach((close) => close());
  }, [addEventListener, patchJobs, queryClient]);

  function removeSelectedIds(ids: string[]) {
    const idSet = new Set(ids);
    setSelectedIds((prev) => {
      const s = new Set(prev);
      idSet.forEach((id) => s.delete(id));
      return s;
    });
  }

  function markApplicationsAsQueued(ids: string[]) {
    const idSet = new Set(ids);
    patchJobs((job) => idSet.has(job.id) ? {
      ...job,
      status: "queued",
      failureReason: undefined,
      haltReason: undefined,
      cancellationReason: undefined,
    } : job);
    for (const id of ids) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobApplication.detail(id) });
    }
  }

  function removeApplicationsFromCache(ids: string[]) {
    const idSet = new Set(ids);
    queryClient.setQueriesData(
      { queryKey: queryKeys.jobApplication.lists() },
      (oldData: FetchAllJobApplicationsResponse | undefined) => {
        if (!oldData) return oldData;

        const data = oldData.data.filter((job) => !idSet.has(job.id));
        const removedCount = oldData.data.length - data.length;
        return {
          ...oldData,
          data,
          total: Math.max(0, oldData.total - removedCount),
        };
      },
    );
  }

  async function retryApplications(ids: string[], resumeId?: string) {
    const uniqueIds = [...new Set(ids)];
    if (uniqueIds.length === 0) return;

    setRetryingIds((prev) => {
      const s = new Set(prev);
      uniqueIds.forEach((id) => s.add(id));
      return s;
    });

    const results = await Promise.allSettled(
      uniqueIds.map((id) => retryJobApplication(id, resumeId)),
    );
    const succeededIds = uniqueIds.filter(
      (_, index) => results[index].status === "fulfilled",
    );
    const failedCount = uniqueIds.length - succeededIds.length;

    if (succeededIds.length > 0) {
      markApplicationsAsQueued(succeededIds);
      removeSelectedIds(succeededIds);
    }

    if (failedCount > 0) {
      toast.error(
        failedCount === 1
          ? "Failed to retry 1 application"
          : `Failed to retry ${failedCount} applications`,
      );
      queryClient.invalidateQueries({
        queryKey: queryKeys.jobApplication.lists(),
      });
    }

    setRetryingIds((prev) => {
      const s = new Set(prev);
      uniqueIds.forEach((id) => s.delete(id));
      return s;
    });
  }

  async function handleConfirmCancel(reason: string) {
    if (!cancelDialogJobId) return;
    setIsCancelling(true);
    try {
      await cancelJobApplication(cancelDialogJobId, reason || undefined);
      toast.success("Application cancellation initiated");
      queryClient.invalidateQueries({
        queryKey: queryKeys.jobApplication.lists(),
      });
    } catch {
      toast.error("Failed to cancel application");
    } finally {
      setIsCancelling(false);
      setCancelDialogJobId(null);
    }
  }

  function handleStatusFilterChange(status?: JobStatus) {
    setStatusFilter(status);
    setPageIndex(0);
  }

  function handleResponseStatusFilterChange(status?: WritableReply) {
    setResponseStatusFilter(status);
    setPageIndex(0);
  }

  async function handleResponseStatusChange(id: string, responseStatus: WritableReply) {
    const previous = (jobApplications.find((job) => job.id === id) ?? (currentJob?.id === id ? currentJob : undefined))?.responseStatus;
    if (!previous || previous === responseStatus || updatingResponseStatusIds.has(id)) return;

    setUpdatingResponseStatusIds((ids) => new Set(ids).add(id));
    await queryClient.cancelQueries({ queryKey: queryKeys.jobApplication.lists() });
    patchJobs((job) => job.id === id ? { ...job, responseStatus } : job);
    try {
      await patchJobApplication(id, { responseStatus });
    } catch {
      patchJobs((job) => job.id === id ? { ...job, responseStatus: previous } : job);
      toast.error("Failed to update response status");
    } finally {
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobApplication.lists() });
      setUpdatingResponseStatusIds((ids) => {
        const next = new Set(ids);
        next.delete(id);
        return next;
      });
    }
  }

  function clearFilters() {
    setStatusFilter(undefined);
    setResponseStatusFilter(undefined);
    setPageIndex(0);
  }

  function handleOpen(id: string) {
    setOpenJob(jobApplications.find((job) => job.id === id));
  }

  function handleViewChange(next: "list" | "board") {
    setParams((current) => {
      const updated = new URLSearchParams(current);
      if (next === "board") updated.set("view", next);
      else updated.delete("view");
      return updated;
    }, { replace: true });
  }

  async function handleRetryAll() {
    if (!selectedResumeId || resumesLoading) return;
    await retryApplications([...selectedIds], selectedResumeId);
    setRetryPopoverOpen(false);
  }

  async function handleConfirmDeleteSelected() {
    if (!deleteIds?.length) return;
    const ids = deleteIds;

    setIsDeleting(true);
    const results = await Promise.allSettled(
      ids.map((id) => deleteJobApplication(id)),
    );
    const succeededIds = ids.filter(
      (_, index) => results[index].status === "fulfilled",
    );
    const failedCount = ids.length - succeededIds.length;

    if (succeededIds.length > 0) {
      removeApplicationsFromCache(succeededIds);
      removeSelectedIds(succeededIds);
      setOpenJob((job) => job && succeededIds.includes(job.id) ? undefined : job);
      toast.success(
        succeededIds.length === 1
          ? "Application deleted"
          : `${succeededIds.length} applications deleted`,
      );
    }

    if (failedCount > 0) {
      toast.error(
        failedCount === 1
          ? "Failed to delete 1 application"
          : `Failed to delete ${failedCount} applications`,
      );
      queryClient.invalidateQueries({
        queryKey: queryKeys.jobApplication.lists(),
      });
    }

    setIsDeleting(false);
    setDeleteIds(null);
    void queryClient.invalidateQueries({ queryKey: queryKeys.jobApplication.lists() });
  }

  function selectApplications(ids: string[], checked: boolean) {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  const hasFilters = !!(activeSearch || statusFilter || responseStatusFilter);
  const viewProps = {
    apps: jobApplications,
    openId: currentJob?.id,
    updatingReply: updatingResponseStatusIds,
    onOpen: handleOpen,
    onReplyChange: handleResponseStatusChange,
  };
  const selectedActions = <>
    <span className="shrink-0">{selectedIds.size} selected</span>
    <ResumeSelectionPopover
      selectedCount={selectedIds.size}
      resumes={resumes}
      selectedResumeId={selectedResumeId}
      onResumeChange={setSelectedResumeId}
      isLoading={retryingIds.size > 0 || resumesLoading}
      open={retryPopoverOpen}
      onOpenChange={setRetryPopoverOpen}
      onConfirm={() => void handleRetryAll()}
      triggerLabel="Retry Auto-Apply"
      description="Use this resume for the selected applications."
      emptyMessage="Upload a resume before retrying."
      confirmLabel="Continue"
    />
    <Btn variant="danger" size="sm" onClick={() => setDeleteIds([...selectedIds])} disabled={isDeleting || retryingIds.size > 0}>Delete</Btn>
    <Btn variant="quiet" size="sm" onClick={() => setSelectedIds(new Set())}>Clear</Btn>
  </>;

  return (
    <div className="flex min-h-full">
      <div className="min-w-0 flex-1">
        <Page title="Applications" action={applyButton}>
          <div className="flex flex-col gap-3">
            <ResultsToolbar tabs={tabs}>
              <SearchBox value={searchInput} onChange={setSearchInput} placeholder="Search for companies…" />
              <ViewSwitch value={view} onChange={handleViewChange} options={[
                { value: "list", label: "List", icon: <ListView /> },
                { value: "board", label: "Board", icon: <BoardView /> },
              ]} />
              <FilterMenu status={statusFilter} reply={responseStatusFilter} onStatus={handleStatusFilterChange}
                onReply={handleResponseStatusFilterChange} onClear={clearFilters} />
            </ResultsToolbar>
            {isPending ? <ResultsLoading />
              : isError ? <ResultsError title="Couldn’t load applications" onRetry={() => void refetch()} />
              : jobApplications.length === 0 ? <EmptyState art={hasFilters ? "pending" : "send"}
                title={hasFilters ? "Nothing matches those filters" : "No applications yet"}
                body={hasFilters ? "Clear a filter or two to see more." : "Paste a job link to start your first application."}
                action={hasFilters ? <Btn variant="outline" onClick={() => { clearFilters(); setActiveSearch(""); setSearchInput(""); }}>Clear filters</Btn> : applyButton} />
              : view === "board" ? <ApplicationBoard {...viewProps} />
              : <ApplicationList {...viewProps} selected={selectedIds} onSelect={selectApplications} actions={selectedActions} />}
            <ResultsFooter page={pageIndex} size={APPLICATIONS_PAGE_SIZE} shown={jobApplications.length} total={total}
              fetching={isFetching} onPageChange={setPageIndex} />
          </div>
        </Page>
      </div>
      <ResponsivePanel open={!!currentJob} label="Application details" onClose={() => setOpenJob(undefined)}>
        {currentJob && <JobPanel key={currentJob.id} app={currentJob} savingReply={updatingResponseStatusIds.has(currentJob.id)}
          retrying={retryingIds.has(currentJob.id)} onClose={() => setOpenJob(undefined)} onReplyChange={handleResponseStatusChange}
          onResolve={() => setActionDialogJobId(currentJob.id)} onRetry={() => void retryApplications([currentJob.id])}
          onLiveView={() => setLiveViewJobId(currentJob.id)} onCancel={() => setCancelDialogJobId(currentJob.id)}
          onDelete={() => setDeleteIds([currentJob.id])} />}
      </ResponsivePanel>
      <UserActionDialog open={!!actionDialogJobId} onOpenChange={(open) => { if (!open) setActionDialogJobId(null); }} jobApplicationId={actionDialogJobId} />
      <ApplicationLiveViewDialog open={!!liveViewJobId} onOpenChange={(open) => { if (!open) setLiveViewJobId(null); }} jobApplicationId={liveViewJobId} />
      <CancelApplicationDialog open={!!cancelDialogJobId} onOpenChange={(open) => { if (!open) setCancelDialogJobId(null); }} onConfirm={handleConfirmCancel} isLoading={isCancelling} />
      <DeleteApplicationsDialog open={!!deleteIds} onOpenChange={(open) => { if (!open && !isDeleting) setDeleteIds(null); }}
        selectedCount={deleteIds?.length ?? 0} onConfirm={handleConfirmDeleteSelected} isLoading={isDeleting} />
    </div>
  );
}

interface DeleteApplicationsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedCount: number;
  onConfirm: () => void;
  isLoading: boolean;
}

function DeleteApplicationsDialog({
  open,
  onOpenChange,
  selectedCount,
  onConfirm,
  isLoading,
}: DeleteApplicationsDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Applications</AlertDialogTitle>
          <AlertDialogDescription>
            This will remove {selectedCount} selected{" "}
            {selectedCount === 1 ? "application" : "applications"} from your
            list.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Go Back</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
            disabled={isLoading || selectedCount === 0}
            className="bg-red-500 hover:bg-red-600 text-white"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-1" />
                Deleting...
              </>
            ) : (
              "Delete"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
