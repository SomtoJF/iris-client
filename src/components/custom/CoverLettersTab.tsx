import { useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Btn, CompanyAvatar, EmptyState, JobTitle, Logo, Page, SearchBox, TableHead } from "@/components/redesign/ui";
import { Add } from "@/components/redesign/icons";
import dayjs from "@/lib/dayjs";
import { cn } from "@/lib/utils";
import { useRealtimeEvents } from "@/context/RealTimeEventContext";
import { toast } from "@/hooks/toast";
import { queryKeys } from "@/querykeyfactory";
import { fetchCoverLetters, regenerateCoverLetter, type CoverLetterListItem, type CoverLetterStatus, type FetchCoverLettersResponse } from "@/services/coverletter";
import { APPLICATIONS_PAGE_SIZE, ResultsError, ResultsFooter, ResultsLoading, ResultsToolbar } from "@/pages/applications/components";
import { CoverLetterPanel, type FlushLetterRef } from "@/pages/applications/cover-letter-panel";
import CreateCoverLetterDialog from "./CreateCoverLetterDialog";

const COLS = "grid grid-cols-[minmax(240px,1fr)_180px_150px] items-center";
const statusTone = {
  ready: { label: "Ready", className: "text-grey-800" },
  processing: { label: "Writing…", className: "text-purple-400" },
  failed: { label: "Failed", className: "text-red-600" },
};

function Letters({ letters, openId, retryingId, onOpen, onRetry }: {
  letters: CoverLetterListItem[];
  openId: string | null;
  retryingId: string | null;
  onOpen: (id: string) => void;
  onRetry: (id: string) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[570px]">
        <TableHead className={COLS}>
          <span className="px-3">Company</span><span className="px-3 text-right">Status</span><span className="px-3 text-right">Created</span>
        </TableHead>
        {letters.map((letter) => (
          <div key={letter.id} onClick={() => onOpen(letter.id)}
            className={cn(COLS, "h-[72px] cursor-pointer border-b border-grey-50 px-2 hover:bg-grey-25", openId === letter.id && "bg-grey-25")}>
            <button type="button" onClick={(event) => { event.stopPropagation(); onOpen(letter.id); }} className="flex min-w-0 items-center gap-3 px-3 text-left">
              {letter.companyDomain ? <Logo name={letter.companyName} domain={letter.companyDomain} /> : <CompanyAvatar name={letter.companyName} />}
              <JobTitle title={letter.jobTitle} company={letter.companyName} />
            </button>
            <div className="flex items-center justify-end gap-2 px-3">
              <span className={cn("ts-sm", statusTone[letter.status].className)}>{statusTone[letter.status].label}</span>
              {letter.status === "failed" && <Btn variant="outline" size="sm" disabled={retryingId !== null}
                onClick={(event) => { event.stopPropagation(); onRetry(letter.id); }}>Retry</Btn>}
            </div>
            <span className="ts-sm px-3 text-right text-grey-400">{letter.createdAt && dayjs(letter.createdAt).fromNow()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CoverLettersTab({ tabs, applyButton, flushLetter }: {
  tabs: ReactNode;
  applyButton: ReactNode;
  flushLetter: FlushLetterRef;
}) {
  const [pageIndex, setPageIndex] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [viewId, setViewId] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { addEventListener } = useRealtimeEvents();

  const { data, isFetching, isPending, isError, refetch } = useQuery({
    queryKey: queryKeys.coverLetter.list({ page: pageIndex + 1, limit: APPLICATIONS_PAGE_SIZE, search: search || undefined }),
    queryFn: () => fetchCoverLetters(pageIndex + 1, APPLICATIONS_PAGE_SIZE, search || undefined),
  });
  const coverLetters = data?.data ?? [];
  const total = data?.total ?? 0;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPageIndex(0);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    function finish(id: string, status: CoverLetterStatus) {
      queryClient.setQueriesData<FetchCoverLettersResponse>({ queryKey: queryKeys.coverLetter.lists() }, (old) => old && ({
        ...old,
        data: old.data.map((letter) => letter.id === id ? { ...letter, status } : letter),
      }));
      void queryClient.invalidateQueries({ queryKey: queryKeys.coverLetter.detail(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.coverLetter.lists() });
    }

    const onReady = addEventListener("COVER_LETTER_READY", ({ coverLetterId }) => {
      finish(coverLetterId, "ready");
      toast.success("Cover letter ready");
    });
    const onFailed = addEventListener("COVER_LETTER_FAILED", ({ coverLetterId }) => {
      finish(coverLetterId, "failed");
      toast.error("Cover letter generation failed");
    });
    return () => { onReady(); onFailed(); };
  }, [addEventListener, queryClient]);

  async function selectLetter(id: string | null) {
    if (id === viewId) return;
    if (flushLetter.current && !await flushLetter.current()) return;
    setViewId(id);
  }

  async function retryLetter(id: string) {
    if (retryingId || (flushLetter.current && !await flushLetter.current())) return;
    setRetryingId(id);
    try {
      await regenerateCoverLetter({ id });
      void queryClient.invalidateQueries({ queryKey: queryKeys.coverLetter.detail(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.coverLetter.lists() });
      toast.success("Regeneration started");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to retry cover letter");
    } finally {
      setRetryingId(null);
    }
  }

  const newButton = <Btn variant="outline" size="md" onClick={() => setIsCreateOpen(true)}><Add />New cover letter</Btn>;
  return (
    <div className="flex min-h-full">
      <div className="min-w-0 flex-1">
        <Page title="Applications" action={applyButton}>
          <div className="flex flex-col gap-3">
            <ResultsToolbar tabs={tabs}>
              <SearchBox always value={searchInput} onChange={setSearchInput} placeholder="Search for companies…" />
              {newButton}
            </ResultsToolbar>
            {isPending ? <ResultsLoading />
              : isError ? <ResultsError title="Couldn’t load cover letters" onRetry={() => void refetch()} />
              : coverLetters.length ? <Letters letters={coverLetters} openId={viewId} retryingId={retryingId}
                onOpen={(id) => void selectLetter(id)} onRetry={(id) => void retryLetter(id)} />
              : <EmptyState art={search ? "pending" : "deliver"} title={search ? "No letters match that search" : "No cover letters yet"}
                body={search ? "Try a company name or a role." : "Create a cover letter to edit and reuse it here."}
                action={search ? <Btn variant="outline" onClick={() => { setSearch(""); setSearchInput(""); }}>Clear search</Btn> : newButton} />}
            <ResultsFooter page={pageIndex} size={APPLICATIONS_PAGE_SIZE} shown={coverLetters.length} total={total} fetching={isFetching} onPageChange={setPageIndex} />
          </div>
        </Page>
      </div>
      {viewId && <CoverLetterPanel key={viewId} id={viewId} flushLetter={flushLetter} onClose={() => void selectLetter(null)} />}
      <CreateCoverLetterDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} onCreated={() => setPageIndex(0)} />
    </div>
  );
}
