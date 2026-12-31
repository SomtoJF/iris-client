import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { countries } from "country-data-list";
import { useSearchParams } from "react-router";

import { Input } from "@/components/redesign/form";
import {
  CheckCircle,
  History,
  Left,
  Loading,
  Location,
  Right,
  Search,
} from "@/components/redesign/icons";
import {
  Btn,
  Check,
  CompanyAvatar,
  EmptyState,
  JobTitle,
  LinkPill,
  Logo,
  Shimmer,
  TableHead,
} from "@/components/redesign/ui";
import { useOptionalRealtimeEvents } from "@/context/RealTimeEventContext";
import { cn } from "@/lib/utils";
import dayjs from "@/lib/dayjs";
import { CountryDropdown } from "@/components/ui/country-dropdown";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/toast";
import { queryKeys } from "@/querykeyfactory";
import { applyToJob } from "@/services/job";
import { useFetchCurrentUser } from "@/hooks/user";
import { fetchResumes } from "@/services/resume";
import { ApiError } from "@/services/api";
import {
  fetchJobSearchHistory,
  fetchLatestJobSearchRun,
  searchJobs,
  subscribeToJobSearchRun,
  type DiscoveredJob,
  type JobSearchHistoryEntry,
} from "@/services/jobSearch";
import { ResumeSelectionPopover } from "./ResumeSelectionPopover";

const DATE_RANGE_LABELS = {
  any: "Any time",
  "1d": "Past 24 hours",
  w: "Past week",
  m: "Past month",
  y: "Past year",
} as const;

type DateRange = keyof typeof DATE_RANGE_LABELS;
type SearchFilters = {
  searchQuery: string;
  location: string;
  dateCutoff: DateRange;
};

const COLUMNS =
  "grid grid-cols-[38px_minmax(0,1fr)_200px_120px_120px] items-center";
const JOBS_PER_PAGE = 10;
const NO_JOBS: DiscoveredJob[] = [];
const NO_SELECTION = new Set<string>();
const RECENT_CHIP =
  "ts-sm inline-flex h-8 max-w-full items-center gap-1.5 rounded-[10px] border border-grey-100 px-2.5 text-grey-600 transition-colors hover:bg-grey-25 hover:text-grey-900 disabled:opacity-50";

function normalizeDateRange(value?: string | null): DateRange {
  switch (value?.trim().toLowerCase()) {
    case "1d":
    case "d":
    case "day":
      return "1d";
    case "w":
    case "week":
    case "7d":
      return "w";
    case "m":
    case "month":
    case "30d":
      return "m";
    case "y":
    case "year":
      return "y";
    default:
      return "any";
  }
}

function findCountry(code: string | null) {
  return countries.all.find(
    (country) => country.alpha2 === code?.trim().toUpperCase(),
  );
}

function filtersFromUrl(params: URLSearchParams): SearchFilters {
  return {
    searchQuery: params.get("q")?.trim() ?? "",
    location: findCountry(params.get("loc"))?.alpha2 ?? "NG",
    dateCutoff: normalizeDateRange(params.get("date")),
  };
}

function SearchForm({
  filters,
  onChange,
  onSubmit,
  isSearching,
}: {
  filters: SearchFilters;
  onChange: (filters: SearchFilters) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  isSearching: boolean;
}) {
  const country = findCountry(filters.location);
  return (
    <form
      onSubmit={onSubmit}
      className="grid gap-2 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_150px_auto]"
    >
      <Input
        icon={<Search />}
        aria-label="Role"
        value={filters.searchQuery}
        onChange={(event) =>
          onChange({ ...filters, searchQuery: event.target.value })
        }
        placeholder="Role, e.g. Product Designer"
      />
      <CountryDropdown
        aria-label={`Location: ${country?.name ?? "Select country"}`}
        defaultValue={country?.alpha3}
        onChange={(value) => onChange({ ...filters, location: value.alpha2 })}
        placeholder="Select location"
        icon={<Location className="size-4 shrink-0 text-grey-400" />}
        className="ts-sm h-[38px] rounded-[10px] border-grey-100 bg-white text-grey-900 hover:border-grey-200 focus:border-purple-300 focus:ring-[3px] focus:ring-purple-50 [&>svg]:shrink-0 [&>svg]:text-grey-500"
        popoverClassName="iris-redesign rounded-[16px] border-grey-100 bg-white text-grey-900 ring-0 [&_[cmdk-input]]:ts-sm [&_[cmdk-input]]:placeholder:text-grey-400 [&_[cmdk-item]]:ts-sm [&_[cmdk-item]]:aria-selected:bg-grey-50 [&_[cmdk-item]]:aria-selected:text-grey-900"
      />
      <Select
        value={filters.dateCutoff}
        onValueChange={(value) =>
          onChange({ ...filters, dateCutoff: normalizeDateRange(value) })
        }
      >
        <SelectTrigger
          aria-label="Posted"
          className="w-full data-[size=default]:h-[38px]"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="iris-redesign">
          <SelectGroup>
            {Object.entries(DATE_RANGE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <Btn type="submit" variant="dark" size="md" disabled={isSearching}>
        {isSearching ? <Loading className="animate-spin" /> : <Search />}
        Search
      </Btn>
    </form>
  );
}

function HistoryChip({
  entry,
  disabled,
  onUse,
}: {
  entry: JobSearchHistoryEntry;
  disabled: boolean;
  onUse: (entry: JobSearchHistoryEntry) => void;
}) {
  const country = findCountry(entry.location)?.name ?? entry.location;
  return (
    <button
      type="button"
      className={RECENT_CHIP}
      onClick={() => onUse(entry)}
      disabled={disabled}
      title={`${DATE_RANGE_LABELS[normalizeDateRange(entry.dateCutoff)]} · Searched ${entry.requestedAt && dayjs(entry.requestedAt).fromNow()}`}
    >
      <span className="truncate">{entry.searchQuery}</span>
      {country && <span className="shrink-0 text-grey-400">· {country}</span>}
    </button>
  );
}

function SearchHistory({
  entries,
  status,
  isSearching,
  onUse,
}: {
  entries: JobSearchHistoryEntry[];
  status: "pending" | "error" | "success";
  isSearching: boolean;
  onUse: (entry: JobSearchHistoryEntry) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-8 flex-wrap items-center gap-2">
      <span className="ts-sm mr-1 inline-flex items-center gap-1.5 text-grey-400 [&_svg]:size-4">
        <History />
        Recent
      </span>
      {status === "pending" &&
        [0, 1, 2].map((index) => <Shimmer key={index} className="h-8 w-32" />)}
      {status === "error" && (
        <span className="ts-sm text-grey-400">
          Couldn't load recent searches.
        </span>
      )}
      {status === "success" && entries.length === 0 && (
        <span className="ts-sm text-grey-400">
          Your searches will show up here.
        </span>
      )}
      {entries.slice(0, 5).map((entry) => (
        <HistoryChip
          key={historyKey(entry)}
          entry={entry}
          disabled={isSearching}
          onUse={onUse}
        />
      ))}
      {entries.length > 5 && (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Btn variant="outline">All searches</Btn>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-[min(28rem,calc(100vw-2rem))]"
          >
            <h2 className="ts-sm-bold mb-2 text-grey-900">Recent searches</h2>
            <div className="flex max-h-72 flex-wrap gap-2 overflow-y-auto">
              {entries.map((entry) => (
                <HistoryChip
                  key={historyKey(entry)}
                  entry={entry}
                  disabled={isSearching}
                  onUse={(selected) => {
                    setOpen(false);
                    onUse(selected);
                  }}
                />
              ))}
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

function historyKey(entry: JobSearchHistoryEntry) {
  return JSON.stringify([
    entry.searchQuery,
    entry.location,
    entry.dateCutoff,
    entry.requestedAt,
  ]);
}

function jobOrderRank(value: string) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index++) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 0x01000193);
  }
  // Mix similar URLs before using their hashes as ranks.
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
}

function orderJobs(jobs: DiscoveredJob[], viewKey: string) {
  return jobs
    .map((job) => ({
      job,
      unverified: Number(Boolean(job.locationUnverified)),
      employerSite: Number(isEmployerSite(job)),
      rank: jobOrderRank(JSON.stringify([viewKey, job.url])),
    }))
    .sort(
      (first, second) =>
        first.unverified - second.unverified ||
        second.employerSite - first.employerSite ||
        first.rank - second.rank ||
        first.job.url.localeCompare(second.job.url),
    )
    .map(({ job }) => job);
}

function isEmployerSite(job: DiscoveredJob) {
  const domain = job.companyDomain?.toLowerCase().replace(/^www\./, "");
  if (!domain) return false;
  try {
    const host = new URL(job.url).hostname.toLowerCase();
    return host === domain || host.endsWith(`.${domain}`);
  } catch {
    return false;
  }
}

function ResultRow({
  job,
  started,
  pending,
  selected,
  onSelect,
  onApply,
}: {
  job: DiscoveredJob;
  started: boolean;
  pending: boolean;
  selected: boolean;
  onSelect: (checked: boolean) => void;
  onApply: () => void;
}) {
  const done = job.applied || started;
  const postedDate = dayjs(job.datePosted);
  const posted =
    job.datePosted &&
    (postedDate.isValid() ? postedDate.fromNow() : job.datePosted);
  return (
    <div
      className={cn(
        COLUMNS,
        "h-16 border-b border-grey-50 px-2 transition-colors hover:bg-grey-25",
      )}
    >
      {done || pending ? (
        <span />
      ) : (
        <Check
          label={`Select ${job.title} at ${job.companyName}`}
          checked={selected}
          onChange={onSelect}
        />
      )}
      <div className="flex min-w-0 items-center gap-3 px-3">
        {job.companyDomain ? (
          <Logo name={job.companyName} domain={job.companyDomain} />
        ) : (
          <CompanyAvatar name={job.companyName} />
        )}
        <div className="min-w-0">
          <JobTitle title={job.title} company={job.companyName} />
          {job.locationUnverified && (
            <span className="block truncate text-[11px] text-grey-600">
              Check location eligibility
            </span>
          )}
        </div>
      </div>
      <span className="min-w-0 px-3">
        <LinkPill href={job.url} />
      </span>
      <span className="ts-sm px-3 text-grey-400">{posted || "—"}</span>
      <span className="flex justify-end px-1">
        {done ? (
          <span className="ts-sm inline-flex items-center gap-1.5 text-green-600 [&_svg]:size-4">
            <CheckCircle />
            {started ? "Applying" : "Applied"}
          </span>
        ) : (
          <Btn
            variant="quiet"
            disabled={pending}
            aria-label={`Apply to ${job.title} at ${job.companyName}`}
            onClick={onApply}
          >
            {pending ? "Starting…" : "Apply"}
          </Btn>
        )}
      </span>
    </div>
  );
}

function SearchResults({
  jobs,
  totalJobs,
  page,
  onPageChange,
  started,
  applying,
  availableUrls,
  selected,
  selectedCount,
  onSelect,
  onSelectAll,
  onApply,
  selectionActions,
}: {
  jobs: DiscoveredJob[];
  totalJobs: number;
  page: number;
  onPageChange: (page: number) => void;
  started: Set<string>;
  applying: Set<string>;
  availableUrls: string[];
  selected: Set<string>;
  selectedCount: number;
  onSelect: (url: string, checked: boolean) => void;
  onSelectAll: (urls: string[]) => void;
  onApply: (url: string) => void;
  selectionActions: ReactNode;
}) {
  const allSelected =
    availableUrls.length > 0 && selectedCount === availableUrls.length;
  const firstJob = page * JOBS_PER_PAGE + 1;
  const lastJob = firstJob + jobs.length - 1;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex min-h-[38px] flex-wrap items-center justify-between gap-3">
        <span className="ts-sm text-grey-500">
          {totalJobs} {totalJobs === 1 ? "role" : "roles"}
          {selectedCount > 0 && ` · ${selectedCount} selected`}
        </span>
        {selectionActions}
      </div>
      <div
        className="overflow-x-auto"
        role="region"
        aria-label="Search results"
        tabIndex={0}
      >
        <div className="min-w-[640px]">
          <TableHead className={COLUMNS}>
            {availableUrls.length > 0 ? (
              <Check
                header
                label="Select all jobs on this page"
                checked={allSelected}
                indeterminate={!allSelected && selectedCount > 0}
                onChange={(checked) =>
                  onSelectAll(checked ? availableUrls : [])
                }
              />
            ) : (
              <span />
            )}
            <span className="px-3">Role</span>
            <span className="px-3">Posting</span>
            <span className="px-3">Posted</span>
            <span />
          </TableHead>
          {jobs.map((job) => (
            <ResultRow
              key={job.url}
              job={job}
              started={started.has(job.url)}
              pending={applying.has(job.url)}
              selected={selected.has(job.url)}
              onSelect={(checked) => onSelect(job.url, checked)}
              onApply={() => onApply(job.url)}
            />
          ))}
        </div>
      </div>
      {totalJobs > JOBS_PER_PAGE && (
        <nav
          aria-label="Search results pages"
          className="flex items-center justify-between gap-3"
        >
          <span aria-live="polite" className="ts-sm tabular-nums text-grey-400">
            {firstJob}–{lastJob} of {totalJobs}
          </span>
          <div className="flex items-center gap-2">
            <Btn
              variant="outline"
              size="sm"
              aria-label="Previous page"
              disabled={page === 0}
              onClick={() => onPageChange(page - 1)}
            >
              <Left />
            </Btn>
            <Btn
              variant="outline"
              size="sm"
              aria-label="Next page"
              disabled={lastJob >= totalJobs}
              onClick={() => onPageChange(page + 1)}
            >
              <Right />
            </Btn>
          </div>
        </nav>
      )}
    </div>
  );
}

const autoSelectResume = "auto";

export default function SearchJobsTab() {
  const { user } = useFetchCurrentUser();
  const { addEventListener, isConnected } = useOptionalRealtimeEvents() ?? {};
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [draftFilters, setFilters] = useState<SearchFilters | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failedSubmissionRun, setFailedSubmissionRun] = useState<
    string | null | undefined
  >();
  const userId = user?.id;
  const latestKey = useMemo(() => queryKeys.jobSearch.latest(userId), [userId]);
  const latest = useQuery({
    queryKey: latestKey,
    queryFn: ({ signal }) => fetchLatestJobSearchRun(signal),
    enabled: Boolean(user?.id),
    refetchOnMount: "always",
    refetchInterval: (query) =>
      query.state.data?.status === "processing" ? 5000 : false,
  });
  const run = latest.data;
  const filters =
    draftFilters ??
    (run
      ? {
          searchQuery: run.searchQuery,
          location: run.location,
          dateCutoff: normalizeDateRange(run.dateCutoff),
        }
      : filtersFromUrl(searchParams));
  const restoring =
    latest.isPending || (!latest.isFetchedAfterMount && latest.isFetching);
  const isSearching = restoring || submitting || run?.status === "processing";
  const [resultsView, setResultsView] = useState<{
    key: string;
    page: number;
    selected: Set<string>;
  } | null>(null);
  const [started, setStarted] = useState<Set<string>>(() => new Set());
  const [applying, setApplying] = useState<Set<string>>(() => new Set());
  const [resumePickerOpen, setResumePickerOpen] = useState(false);
  const [resumeChoice, setResumeChoice] = useState("");
  const initialSearchStarted = useRef(false);
  const searchInFlight = useRef(false);

  const history = useQuery({
    queryKey: queryKeys.jobSearch.history(),
    queryFn: fetchJobSearchHistory,
  });
  const { data: resumes = [] } = useQuery({
    queryKey: queryKeys.resume.all,
    queryFn: fetchResumes,
  });
  const pickedResume = resumes.find((resume) => resume.id === resumeChoice);
  const defaultResume = resumes.find((resume) => resume.isActive) ?? resumes[0];
  const resumeId =
    pickedResume?.id ??
    (user?.resumeAutoSelect ? autoSelectResume : (defaultResume?.id ?? ""));

  const runSearch = useCallback(
    async (next: SearchFilters) => {
      const query = next.searchQuery.trim();
      if (searchInFlight.current || isSearching || !query) return;
      searchInFlight.current = true;
      initialSearchStarted.current = true;

      setFilters({ ...next, searchQuery: query });
      setSearchParams(
        (current) => {
          const params = new URLSearchParams(current);
          params.set("q", query);
          params.set("loc", next.location);
          params.set("date", next.dateCutoff);
          return params;
        },
        { replace: true },
      );
      setSubmitting(true);
      setFailedSubmissionRun(undefined);
      setResultsView(null);
      setResumePickerOpen(false);

      try {
        const accepted = await searchJobs({
          ...next,
          searchQuery: query,
          dateCutoff: next.dateCutoff === "any" ? null : next.dateCutoff,
        });
        await queryClient.cancelQueries({ queryKey: latestKey });
        queryClient.setQueryData(latestKey, accepted);
        void queryClient.invalidateQueries({
          queryKey: queryKeys.jobSearch.history(),
        });
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 409)) {
          setFailedSubmissionRun(run?.runId ?? null);
          toast.error(
            error instanceof Error ? error.message : "Job search failed",
          );
        }
      } finally {
        await queryClient.invalidateQueries({ queryKey: latestKey });
        searchInFlight.current = false;
        setSubmitting(false);
      }
    },
    [isSearching, latestKey, queryClient, run?.runId, setSearchParams],
  );

  useEffect(() => {
    if (!userId) return;
    const unsubscribe = addEventListener?.(
      ["JOB_SEARCH_RUN_UPDATED", "JOB_SEARCH_COMPANY_UPDATED"],
      () => {
        void queryClient.invalidateQueries({ queryKey: latestKey });
      },
    );
    if (isConnected)
      void queryClient.invalidateQueries({ queryKey: latestKey });
    return unsubscribe;
  }, [addEventListener, isConnected, latestKey, queryClient, userId]);

  const watchedRunId = run?.status === "failed" ? undefined : run?.runId;
  useEffect(() => {
    if (!userId || !watchedRunId) return;
    return subscribeToJobSearchRun(watchedRunId, () => {
      void queryClient.invalidateQueries({ queryKey: latestKey });
    });
  }, [latestKey, queryClient, userId, watchedRunId]);

  const repeatSearch = useCallback(
    (entry: JobSearchHistoryEntry) => {
      const country = findCountry(entry.location);
      if (!country && entry.location)
        toast.info("That location was not recognized. Searching in Nigeria.");
      void runSearch({
        searchQuery: entry.searchQuery,
        location: country?.alpha2 ?? "NG",
        dateCutoff: normalizeDateRange(entry.dateCutoff),
      });
    },
    [runSearch],
  );

  useEffect(() => {
    if (
      initialSearchStarted.current ||
      !latest.isFetchedAfterMount ||
      !latest.isSuccess ||
      latest.data
    )
      return;
    const fromUrl = filtersFromUrl(searchParams);
    if (fromUrl.searchQuery) void runSearch(fromUrl);
  }, [
    latest.data,
    latest.isFetchedAfterMount,
    latest.isSuccess,
    runSearch,
    searchParams,
  ]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!filters.searchQuery.trim()) {
      toast.error("Enter a search query");
      return;
    }
    void runSearch(filters);
  }

  const searchFailed =
    failedSubmissionRun === (run?.runId ?? null) ||
    (!run && latest.isError) ||
    run?.status === "failed";
  const searchCompleted =
    !isSearching && !searchFailed && run?.status === "completed";
  const jobs = searchCompleted ? run.jobs : NO_JOBS;
  const viewKey = JSON.stringify([userId, run?.runId]);
  const orderedJobs = useMemo(() => orderJobs(jobs, viewKey), [jobs, viewKey]);
  const currentView = resultsView?.key === viewKey ? resultsView : null;
  const lastPage = Math.max(0, Math.ceil(jobs.length / JOBS_PER_PAGE) - 1);
  const page = Math.min(currentView?.page ?? 0, lastPage);
  if (searchCompleted && currentView && currentView.page !== page) {
    setResultsView({ key: viewKey, page, selected: new Set() });
    setResumePickerOpen(false);
  }
  const offset = page * JOBS_PER_PAGE;
  const pageJobs = orderedJobs.slice(offset, offset + JOBS_PER_PAGE);
  const selected =
    currentView?.page === page ? currentView.selected : NO_SELECTION;
  const availableUrls = pageJobs
    .filter(
      (job) => !job.applied && !started.has(job.url) && !applying.has(job.url),
    )
    .map((job) => job.url);
  const selectedUrls = availableUrls.filter((url) => selected.has(url));

  function changePage(nextPage: number) {
    setResultsView({ key: viewKey, page: nextPage, selected: new Set() });
    setResumePickerOpen(false);
  }

  function selectJobs(urls: string[]) {
    setResultsView({ key: viewKey, page, selected: new Set(urls) });
  }

  function toggleSelection(url: string, checked: boolean) {
    setResultsView((current) => {
      const currentSelection =
        current?.key === viewKey && current.page === page
          ? current.selected
          : NO_SELECTION;
      const next = new Set(currentSelection);
      if (checked) next.add(url);
      else next.delete(url);
      return { key: viewKey, page, selected: next };
    });
  }

  async function startApplications(urls: string[], selectedResumeId?: string) {
    const eligible = [...new Set(urls)].filter(
      (url) =>
        !applying.has(url) &&
        !started.has(url) &&
        jobs.some((job) => job.url === url && !job.applied),
    );
    if (!eligible.length) return;
    setApplying((current) => new Set([...current, ...eligible]));
    setResumePickerOpen(false);

    const results = await Promise.allSettled(
      eligible.map((jobUrl) =>
        applyToJob({ jobUrl, resumeId: selectedResumeId }),
      ),
    );
    const successes = eligible.filter(
      (_, index) => results[index].status === "fulfilled",
    );
    setApplying(
      (current) =>
        new Set([...current].filter((url) => !eligible.includes(url))),
    );
    setStarted((current) => new Set([...current, ...successes]));
    setResultsView((current) => {
      if (current?.key !== viewKey || current.page !== page) return current;
      return {
        ...current,
        selected: new Set(
          [...current.selected].filter((url) => !successes.includes(url)),
        ),
      };
    });
    if (successes.length)
      void queryClient.invalidateQueries({
        queryKey: queryKeys.jobApplication.lists(),
      });

    const failed = eligible.length - successes.length;
    if (failed === 0) {
      toast.success(
        successes.length === 1
          ? "Application started"
          : `${successes.length} applications started`,
      );
    } else if (
      eligible.length === 1 &&
      results[0].status === "rejected" &&
      results[0].reason instanceof Error
    ) {
      toast.error(results[0].reason.message);
    } else {
      toast.error(
        `${successes.length} application(s) started, ${failed} failed`,
      );
    }
  }

  return (
    <>
      <div className="flex flex-col gap-3">
        <SearchForm
          filters={filters}
          onChange={setFilters}
          onSubmit={submit}
          isSearching={isSearching}
        />
        <SearchHistory
          entries={history.data ?? []}
          status={history.status}
          isSearching={isSearching}
          onUse={repeatSearch}
        />
      </div>
      {!run && !isSearching && !searchFailed && (
        <EmptyState
          art="favorite"
          title="Search for your next role"
          body="Iris looks across job boards. Pick the ones you like and apply to all of them at once."
        />
      )}
      {isSearching && (
        <div className="grid gap-2" role="status" aria-label="Searching">
          <Shimmer className="h-11" />
          {[0, 1, 2, 3, 4].map((index) => (
            <Shimmer key={index} className="h-16" />
          ))}
        </div>
      )}
      {!isSearching && searchFailed && (
        <EmptyState
          art="pending"
          title="Search couldn't finish"
          body="Try your search again."
        />
      )}
      {searchCompleted &&
        (jobs.length === 0 ? (
          <EmptyState
            art="pending"
            title="No roles found"
            body="Try a broader title, another country, or a longer date range."
          />
        ) : (
          <SearchResults
            jobs={pageJobs}
            totalJobs={jobs.length}
            page={page}
            onPageChange={changePage}
            started={started}
            applying={applying}
            availableUrls={availableUrls}
            selected={selected}
            selectedCount={selectedUrls.length}
            onSelect={toggleSelection}
            onSelectAll={selectJobs}
            onApply={(url) => void startApplications([url])}
            selectionActions={
              selectedUrls.length > 0 && (
                <div className="flex gap-2">
                  <Btn
                    variant="outline"
                    size="md"
                    onClick={() => {
                      selectJobs([]);
                      setResumePickerOpen(false);
                    }}
                  >
                    Clear
                  </Btn>
                  <ResumeSelectionPopover
                    selectedCount={selectedUrls.length}
                    resumes={resumes}
                    selectedResumeId={resumeId}
                    autoSelectValue={
                      user?.resumeAutoSelect ? autoSelectResume : undefined
                    }
                    onResumeChange={setResumeChoice}
                    isLoading={false}
                    open={resumePickerOpen}
                    onOpenChange={setResumePickerOpen}
                    onConfirm={() => {
                      if (!resumeId) return;
                      setResumeChoice("");
                      void startApplications(
                        selectedUrls,
                        resumeId === autoSelectResume ? undefined : resumeId,
                      );
                    }}
                    triggerLabel="Apply to"
                    trigger={
                      <Btn variant="dark" size="md">
                        Apply to {selectedUrls.length}
                      </Btn>
                    }
                    description={
                      user?.resumeAutoSelect
                        ? "Let Iris choose for each job, or pick one resume for all."
                        : "Use this resume for the selected jobs."
                    }
                    emptyMessage="Upload a resume before applying."
                    confirmLabel="Confirm application"
                  />
                </div>
              )
            }
          />
        ))}
    </>
  );
}
