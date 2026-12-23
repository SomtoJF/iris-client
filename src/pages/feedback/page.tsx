import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { Btn, EmptyState, Page, ResponsivePanel, SearchBox, Shimmer, TableHead, Tabs, ToolButton } from "@/components/redesign/ui";
import { cn } from "@/lib/utils";
import dayjs from "@/lib/dayjs";
import * as I from "@/components/redesign/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IssueTypePill, PanelError, ResolvedPill, Vote } from "@/components/feedback/feedback-ui";
import { useIssueVote } from "@/components/feedback/use-feedback";
import { usePageTitle } from "@/hooks/page-title";
import { queryKeys } from "@/querykeyfactory";
import { fetchIssues, type IssueFilter, type IssueSort, type IssueType } from "@/services/issue";
import NewIssuePanel from "./new/page";
import IssuePanel from "./issue/[id]/page";

const LIMIT = 20;
const COLS = "grid grid-cols-[64px_minmax(0,1fr)_110px_90px_110px] items-center";
type IssueState = "open" | "resolved" | "all";
type VoteMutation = ReturnType<typeof useIssueVote>;

export default function FeedbackPage() {
  usePageTitle("Feedback");
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<IssueState>("open");
  const [type, setType] = useState<IssueType | "all">("all");
  const [sort, setSort] = useState<IssueSort>("upvotes_desc");
  const [filter, setFilter] = useState<IssueFilter>("");
  const [page, setPage] = useState(1);
  const vote = useIssueVote();
  const panelTrigger = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (search.trim() === debouncedSearch) return;
    const timeout = window.setTimeout(() => {
      setPage(1);
      setDebouncedSearch(search.trim());
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [search, debouncedSearch]);

  const params = {
    page,
    limit: LIMIT,
    search: debouncedSearch || undefined,
    type: type === "all" ? undefined : type,
    resolved: status === "all" ? null : status === "resolved",
    sort: filter === "hot" ? undefined : sort,
    filter: filter || undefined,
  };
  const issues = useQuery({
    queryKey: queryKeys.issue.list(params),
    queryFn: () => fetchIssues(params),
    placeholderData: keepPreviousData,
  });
  const rows = issues.data?.data ?? [];
  const pages = Math.ceil((issues.data?.total ?? 0) / LIMIT);
  const filtered = Boolean(debouncedSearch || filter || type !== "all" || status !== "open");

  if (issues.data && !issues.isPlaceholderData && page > Math.max(1, pages)) {
    setPage(Math.max(1, pages));
  }

  useEffect(() => {
    if (!id && panelTrigger.current) {
      const trigger = panelTrigger.current;
      panelTrigger.current = null;
      const frame = window.requestAnimationFrame(() => trigger.focus());
      return () => window.cancelAnimationFrame(frame);
    }
  }, [id]);

  const openNewPost = (trigger: HTMLButtonElement) => {
    panelTrigger.current = trigger;
    navigate("/feedback/new", {
      replace: Boolean(id),
      state: { fromFeedbackList: !id || location.state?.fromFeedbackList === true },
    });
  };

  const closePanel = () => {
    if (location.state?.fromFeedbackList === true) navigate(-1);
    else navigate("/feedback", { replace: true });
  };

  return (
    <div className="flex min-h-full">
      <div className="min-w-0 flex-1">
        <Page title="Feedback" action={
          <Btn variant="outline" size="md" onClick={(event) => openNewPost(event.currentTarget)}>
            <I.Add />New post
          </Btn>
        }>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs value={status} onChange={(next) => { setStatus(next); setPage(1); }} tabs={[
                { value: "open", label: "Open" },
                { value: "resolved", label: "Resolved" },
                { value: "all", label: "All" },
              ]} />
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <SearchBox value={search} onChange={setSearch} placeholder="Search posts…" />
                <Tabs value={type} onChange={(next) => { setType(next); setPage(1); }} tabs={[
                  { value: "all", label: "All types" },
                  { value: "bug", label: "Bugs" },
                  { value: "feature_request", label: "Ideas" },
                ]} />
                <FeedbackFilters
                  sort={sort}
                  filter={filter}
                  onSort={(next) => { setSort(next); setPage(1); }}
                  onFilter={(next) => {
                    setFilter(next);
                    if (next) setStatus("all");
                    setPage(1);
                  }}
                />
              </div>
            </div>
            {issues.isPending ? (
              <div className="grid gap-2" aria-label="Loading feedback" aria-busy="true">
                <Shimmer className="h-11" />
                {Array.from({ length: 4 }, (_, index) => <Shimmer key={index} className="h-[72px]" />)}
              </div>
            ) : issues.isError ? (
              <PanelError message={issues.error.message} onRetry={() => { void issues.refetch(); }} />
            ) : !rows.length ? (
              <EmptyState
                art={filtered ? "pending" : "send"}
                title={filtered ? "No posts match" : "No feedback yet"}
                body="Found a bug or have an idea? Post it and others can vote."
                action={
                  <Btn variant="outline" size="md" onClick={(event) => openNewPost(event.currentTarget)}>
                    <I.Add />New post
                  </Btn>
                }
              />
            ) : (
              <FeedbackTable
                rows={rows}
                openId={id}
                fromFeedbackList={!id || location.state?.fromFeedbackList === true}
                vote={vote}
                rememberTrigger={(trigger) => { panelTrigger.current = trigger; }}
              />
            )}
            {pages > 1 && (
              <nav aria-label="Feedback pages" className="flex items-center justify-between gap-3">
                <Btn variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Btn>
                <span className="ts-sm text-grey-500">Page {page} of {pages}</span>
                <Btn variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Btn>
              </nav>
            )}
          </div>
        </Page>
      </div>
      <ResponsivePanel open={Boolean(id)} label={id === "new" ? "New post" : "Feedback post"} onClose={closePanel}>
        {id === "new" ? <NewIssuePanel onClose={closePanel} /> : id && <IssuePanel key={id} id={id} onClose={closePanel} vote={vote} />}
      </ResponsivePanel>
    </div>
  );
}

function FeedbackTable({
  rows,
  openId,
  fromFeedbackList,
  vote,
  rememberTrigger,
}: {
  rows: Awaited<ReturnType<typeof fetchIssues>>["data"];
  openId?: string;
  fromFeedbackList: boolean;
  vote: VoteMutation;
  rememberTrigger: (trigger: HTMLElement) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[720px]" role="table" aria-label="Feedback posts">
        <div role="row">
          <TableHead className={COLS}>
            {["Votes", "Post", "Type", "Replies", "Posted"].map((column) => (
              <span key={column} role="columnheader" className={cn("px-3", column === "Posted" && "text-right")}>{column}</span>
            ))}
          </TableHead>
        </div>
        {rows.map((issue) => (
          <div key={issue.id} role="row" className={cn(COLS, "relative h-[72px] border-b border-grey-50 px-2 hover:bg-grey-25 focus-within:bg-grey-25", openId === issue.id && "bg-grey-25")}>
            <div role="cell" className="relative z-10 px-3">
              <Vote
                count={issue.upvoteCount}
                on={issue.userUpvoted}
                onToggle={() => vote.mutate(issue)}
                disabled={issue.isResolved || vote.isPending}
              />
            </div>
            <div role="cell" className="min-w-0 px-3">
              <div className="ts-sm flex items-center gap-2 text-grey-900">
                <Link
                  to={`/feedback/${issue.id}`}
                  replace={Boolean(openId)}
                  state={{ fromFeedbackList }}
                  className="truncate after:absolute after:inset-0"
                  onClick={(event) => rememberTrigger(event.currentTarget)}
                  aria-current={openId === issue.id ? "page" : undefined}
                >
                  {issue.title}
                </Link>
                {issue.isResolved && <ResolvedPill />}
              </div>
              <div className="ts-sm truncate text-grey-400">{issue.summary || issue.contentText}</div>
            </div>
            <div role="cell" className="px-3"><IssueTypePill type={issue.type} /></div>
            <div role="cell" className="ts-sm inline-flex items-center gap-1.5 px-3 tabular-nums text-grey-500 [&_svg]:size-4 [&_svg]:text-grey-400">
              <I.Comment />{issue.commentCount}
            </div>
            <div role="cell" className="ts-sm whitespace-nowrap px-3 text-right text-grey-400">{issue.createdAt && dayjs(issue.createdAt).fromNow()}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FeedbackFilters({
  sort,
  filter,
  onSort,
  onFilter,
}: {
  sort: IssueSort;
  filter: IssueFilter;
  onSort: (sort: IssueSort) => void;
  onFilter: (filter: IssueFilter) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <ToolButton label="Filter and sort posts" active={Boolean(filter || sort === "upvotes_asc")}>
          <I.Filter />
        </ToolButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Show</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={filter} onValueChange={(value) => onFilter(value as IssueFilter)}>
          <DropdownMenuRadioItem value="">All posts</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="hot">Hot</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="mine">Posted by me</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Sort by</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={sort} onValueChange={(value) => onSort(value as IssueSort)}>
          <DropdownMenuRadioItem value="upvotes_desc" disabled={filter === "hot"}>Most upvoted</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="upvotes_asc" disabled={filter === "hot"}>Least upvoted</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
