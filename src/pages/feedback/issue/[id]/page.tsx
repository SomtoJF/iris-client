import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FeedbackEditor } from "@/components/feedback/FeedbackEditor";
import { IssueTypePill, PanelError, ResolvedPill, Vote } from "@/components/feedback/feedback-ui";
import { useFeedbackEditor, type useIssueVote } from "@/components/feedback/use-feedback";
import { Btn, Detail, IconBtn, PanelSection, Pill, Rule, Shimmer, StatusPill } from "@/components/redesign/ui";
import { cn } from "@/lib/utils";
import dayjs from "@/lib/dayjs";
import * as I from "@/components/redesign/icons";
import { toast } from "@/hooks/toast";
import { queryKeys } from "@/querykeyfactory";
import {
  createIssueComment,
  fetchIssue,
  fetchIssueComments,
  markIssueResolved,
  undoUpvoteIssueComment,
  upvoteIssueComment,
  type IssueComment,
  type IssueDetail,
  type IssueJobApplication,
} from "@/services/issue";
import { useUserStore } from "@/zustand/userstore";
import { Copy } from "lucide-react";

const COMMENTS_LIMIT = 20;

export default function IssuePanel({
  id,
  onClose,
  vote,
}: {
  id: string;
  onClose: () => void;
  vote: ReturnType<typeof useIssueVote>;
}) {
  const user = useUserStore((store) => store.user);
  const queryClient = useQueryClient();
  const issue = useQuery({
    queryKey: queryKeys.issue.detail(id),
    queryFn: () => fetchIssue(id),
  });
  const resolve = useMutation({
    mutationFn: () => markIssueResolved(id),
    onSuccess: () => {
      toast.success("Issue resolved");
      return refreshIssue(queryClient, id);
    },
    onError: (error) => toast.error(error.message),
  });

  const data = issue.data;
  const title = data?.title ?? "Feedback post";

  return (
    <div className="flex flex-col gap-[22px] px-5 py-6">
      <div className="flex items-start gap-3">
        {data && (
          <Vote
            count={data.upvoteCount}
            on={data.userUpvoted}
            disabled={data.isResolved || vote.isPending || resolve.isPending}
            onToggle={() => vote.mutate(data)}
          />
        )}
        <h2 className="ts-md-bold min-w-0 flex-1 break-words pt-1 text-grey-900">{title}</h2>
        <IconBtn label="Close" onClick={onClose} className="size-7 [&_svg]:size-5"><I.Close /></IconBtn>
      </div>
      {issue.isPending ? (
        <div className="flex flex-col gap-4" aria-label="Loading feedback post" aria-busy="true">
          <Shimmer className="h-8 w-2/3" /><Shimmer className="h-32" />
        </div>
      ) : issue.isError ? (
        <PanelError message={issue.error.message} onRetry={() => { void issue.refetch(); }} />
      ) : data && (
        <>
          <PanelSection title="Details">
            <div className="grid gap-2">
              <Detail icon={<I.Document3 />} label="Type"><IssueTypePill type={data.type} /></Detail>
              <Detail icon={<I.CircleDotDashed />} label="Status">
                {data.isResolved ? <ResolvedPill /> : <Pill tone="grey" icon={<I.CircleDash />}>Open</Pill>}
              </Detail>
              <Detail icon={<I.Person />} label="Posted by">
                <div className="flex flex-wrap items-center gap-1.5 text-grey-800">
                  <span className="break-all">{data.ownerEmail}</span>
                  {data.isUserOwner && <Pill tone="green">You</Pill>}
                </div>
              </Detail>
              <Detail icon={<I.History />} label="Posted"><span className="text-grey-800">{data.createdAt && dayjs(data.createdAt).fromNow()}</span></Detail>
              {data.createdAt !== data.updatedAt && (
                <Detail icon={<I.History />} label="Updated"><span className="text-grey-800">{data.updatedAt && dayjs(data.updatedAt).fromNow()}</span></Detail>
              )}
            </div>
            {!data.isResolved && (user?.isAdmin || data.isUserOwner) && (
              <div>
                <Btn variant="outline" disabled={resolve.isPending} onClick={() => resolve.mutate()}>
                  {resolve.isPending ? "Resolving…" : "Mark as resolved"}
                </Btn>
              </div>
            )}
          </PanelSection>
          {data.summary && <PanelSection title="Summary"><p className="ts-sm break-words text-grey-600">{data.summary}</p></PanelSection>}
          {data.jobApplication && <LinkedApplication job={data.jobApplication} />}
          <p className="ts-sm whitespace-pre-wrap break-words rounded-[10px] bg-grey-25 p-3 text-grey-600">{data.contentText}</p>
          <Rule />
          <Comments issue={data} />
        </>
      )}
    </div>
  );
}

function LinkedApplication({ job }: { job: IssueJobApplication }) {
  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(job.url);
      toast.success("URL copied");
    } catch {
      toast.error("Failed to copy URL");
    }
  };
  return (
    <blockquote aria-label="Linked job application" className="flex min-w-0 flex-col gap-1.5 border-s-2 border-grey-200 py-1 ps-3">
      <p className="ts-sm-bold break-words text-grey-900">{job.title}</p>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <p className="ts-sm min-w-0 break-words text-grey-600">{job.companyName}</p>
        {job.status && <StatusPill status={job.status} />}
      </div>
      {job.url && (
        <div className="flex min-w-0 items-center gap-1.5">
          <a href={job.url} target="_blank" rel="noreferrer" className="ts-xs min-w-0 truncate text-grey-600 underline-offset-4 hover:text-grey-900 hover:underline">{job.url}</a>
          <IconBtn label="Copy job application URL" onClick={() => { void copyUrl(); }}><Copy /></IconBtn>
        </div>
      )}
    </blockquote>
  );
}

function Comments({ issue }: { issue: IssueDetail }) {
  const queryClient = useQueryClient();
  const id = issue.id;
  const comments = useInfiniteQuery({
    queryKey: queryKeys.issue.comments(id),
    initialPageParam: 1,
    queryFn: ({ pageParam }) => fetchIssueComments({ id, page: pageParam, limit: COMMENTS_LIMIT }),
    getNextPageParam: (lastPage) => lastPage.page * lastPage.limit < lastPage.total ? lastPage.page + 1 : undefined,
  });
  const commentVote = useMutation({
    mutationFn: (comment: IssueComment) => {
      const payload = { id, commentId: comment.id };
      return comment.userUpvoted ? undoUpvoteIssueComment(payload) : upvoteIssueComment(payload);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.issue.comments(id) }),
    onError: (error) => toast.error(error.message),
  });
  const rows = comments.data?.pages.flatMap((page) => page.data) ?? [];
  const total = comments.data?.pages[0]?.total ?? 0;
  return (
    <>
      <PanelSection title={total ? `Comments ${total}` : "Comments"}>
        {comments.isPending ? <Shimmer className="h-16" /> : comments.isError ? (
          <PanelError message={comments.error.message} onRetry={() => { void comments.refetch(); }} />
        ) : rows.length ? (
          <ul className="flex flex-col gap-4">
            {rows.map((comment) => (
              <Comment
                key={comment.id}
                comment={comment}
                onVote={() => commentVote.mutate(comment)}
                disabled={issue.isResolved || commentVote.isPending}
              />
            ))}
          </ul>
        ) : <p className="ts-sm text-grey-400">No comments yet.</p>}
        {comments.hasNextPage && (
          <div>
            <Btn variant="outline" disabled={comments.isFetchingNextPage} onClick={() => { void comments.fetchNextPage(); }}>
              {comments.isFetchingNextPage ? "Loading…" : "Load more comments"}
            </Btn>
          </div>
        )}
      </PanelSection>
      {issue.isResolved ? (
        <p className="ts-sm text-grey-500">Comments and voting are disabled on resolved issues.</p>
      ) : <CommentComposer id={id} />}
    </>
  );
}

function Comment({
  comment,
  disabled,
  onVote,
}: {
  comment: IssueComment;
  disabled: boolean;
  onVote: () => void;
}) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden="true"
        className={cn("ts-xs grid size-6 shrink-0 place-items-center rounded-full", comment.isOwnerAdmin ? "bg-grey-900 text-white" : "bg-grey-50 text-grey-600")}
      >
        {comment.ownerEmail[0]?.toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <div className="ts-xs flex flex-wrap items-center gap-1.5 text-grey-400">
          <span className="break-all text-grey-700">{comment.ownerEmail}</span>
          {comment.isOwnerAdmin && <Pill tone="purple" className="!h-5">Iris team</Pill>}
          {comment.isUserOwner && <Pill tone="green" className="!h-5">You</Pill>}
          <span>· {comment.createdAt && dayjs(comment.createdAt).fromNow()}</span>
        </div>
        <p className="ts-sm mt-1 whitespace-pre-wrap break-words text-grey-800">{comment.commentText}</p>
      </div>
      <Vote count={comment.upvoteCount} on={comment.userUpvoted} label="comment" onToggle={onVote} disabled={disabled} />
    </li>
  );
}

function CommentComposer({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const editor = useFeedbackEditor("Comment", "Add a comment…");
  const post = useMutation({
    mutationFn: async () => {
      const commentJson = JSON.stringify(editor.document);
      const commentText = await editor.blocksToMarkdownLossy(editor.document);
      if (!commentText.trim()) throw new Error("Comment cannot be empty");
      await createIssueComment({ id, commentJson, commentText });
    },
    onSuccess: () => {
      toast.success("Comment posted");
      editor.replaceBlocks(editor.document, []);
      return refreshIssue(queryClient, id);
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <form className="flex flex-col gap-2" onSubmit={(event) => {
      event.preventDefault();
      if (!post.isPending) post.mutate();
    }}>
      <FeedbackEditor editor={editor} editable={!post.isPending} className="[&_.bn-editor]:min-h-20" />
      <div className="flex justify-end">
        <Btn type="submit" variant="dark" disabled={post.isPending}>{post.isPending ? "Posting…" : "Comment"}</Btn>
      </div>
    </form>
  );
}

function refreshIssue(queryClient: ReturnType<typeof useQueryClient>, id: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.issue.detail(id) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.issue.lists() }),
  ]);
}
