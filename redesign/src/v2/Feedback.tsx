// Feedback in the Section 2 language: tabs + search + filter toolbar, table rows with a vote button,
// and the 440px right panel for reading a post (with comments) or writing a new one.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { api, type Issue } from "@/lib/api";
import { ago, Btn, cn, Detail, EmptyState, IconBtn, Page, PanelSection, Pill, Rule, SearchBox, Shimmer, SidePanel, Tabs, TableHead, type Tone } from "./ui";
import { Input, Select, Textarea } from "./form";
import * as I from "./icons";

const TYPE: Record<Issue["type"], { label: string; tone: Tone; icon: ReactNode }> = {
  bug: { label: "Bug", tone: "red", icon: <I.Bug /> },
  feature_request: { label: "Idea", tone: "purple", icon: <I.Bulb /> },
};
const COLS = "grid grid-cols-[64px_minmax(0,1fr)_110px_90px_110px] items-center";

function useVote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { id: string; on: boolean }) => api.upvote(p.id, p.on),
    onMutate: ({ id, on }) => {
      qc.setQueriesData<{ data: Issue[] }>({ queryKey: ["issues"] }, (old) => old && { ...old, data: old.data.map((i) => (i.id === id ? { ...i, userUpvoted: on, upvoteCount: i.upvoteCount + (on ? 1 : -1) } : i)) });
      qc.setQueryData<Issue>(["issue", id], (old) => old && { ...old, userUpvoted: on, upvoteCount: old.upvoteCount + (on ? 1 : -1) });
    },
  });
}
/** 38px vote button: count under an up chevron. Filled, not outlined: Grey/50, or Purple/50 once you've voted. */
function Vote({ count, on, onToggle }: { count: number; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" aria-pressed={on} aria-label={on ? "Remove your vote" : "Vote for this"} onClick={(e) => { e.stopPropagation(); onToggle(); }}
      className={cn("ts-xs flex h-11 w-10 flex-col items-center justify-center rounded-[10px] tabular-nums transition-colors [&_svg]:size-4",
        on ? "bg-purple-50 text-purple-600 hover:bg-purple-100" : "bg-grey-50 text-grey-600 hover:bg-grey-100")}>
      <I.Up />{count}
    </button>
  );
}

function IssuePanel({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient();
  const vote = useVote();
  const issue = useQuery({ queryKey: ["issue", id], queryFn: () => api.issue(id) });
  const comments = useQuery({ queryKey: ["comments", id], queryFn: () => api.comments(id) });
  const [text, setText] = useState("");
  const post = useMutation({ mutationFn: () => api.comment(id, text.trim()), onSuccess: () => { setText(""); qc.invalidateQueries({ queryKey: ["comments", id] }); } });
  const i = issue.data;
  if (!i) return <div className="flex flex-col gap-4 px-5 py-6"><Shimmer className="h-8 w-2/3" /><Shimmer className="h-32" /></div>;
  return (
    <div className="flex flex-col gap-[22px] px-5 py-6">
      <div className="flex items-start gap-3">
        <Vote count={i.upvoteCount} on={i.userUpvoted} onToggle={() => vote.mutate({ id: i.id, on: !i.userUpvoted })} />
        <div className="ts-md-bold min-w-0 flex-1 pt-1 text-grey-900">{i.title}</div>
        <IconBtn label="Close" onClick={onClose} className="size-7 [&_svg]:size-5"><I.Close /></IconBtn>
      </div>
      <PanelSection title="Details">
        <div className="grid gap-2">
          <Detail icon={<I.Document3 />} label="Type"><Pill tone={TYPE[i.type].tone} icon={TYPE[i.type].icon}>{TYPE[i.type].label}</Pill></Detail>
          <Detail icon={<I.CircleDotDashed />} label="Status">{i.isResolved ? <Pill tone="green" icon={<I.CheckCircle />}>Resolved</Pill> : <Pill tone="grey" icon={<I.CircleDash />}>Open</Pill>}</Detail>
          <Detail icon={<I.Person />} label="Posted by"><span className="truncate text-grey-800">{i.ownerEmail}</span></Detail>
          <Detail icon={<I.History />} label="Posted"><span className="text-grey-800">{ago(i.createdAt)}</span></Detail>
          {i.jobApplication && <Detail icon={<I.Suitcase />} label="About"><span className="truncate text-grey-800">{i.jobApplication.title} at {i.jobApplication.companyName}</span></Detail>}
        </div>
      </PanelSection>
      <p className="ts-sm whitespace-pre-line rounded-[10px] bg-grey-25 p-3 text-grey-600">{i.contentText}</p>
      <Rule />
      <PanelSection title={`Comments${comments.data?.data.length ? ` ${comments.data.data.length}` : ""}`}>
        {comments.isPending ? <Shimmer className="h-16" /> : comments.data?.data.length ? (
          <div className="flex flex-col gap-4">
            {comments.data.data.map((c) => (
              <div key={c.id} className="flex gap-3">
                <span className={cn("ts-xs grid size-6 shrink-0 place-items-center rounded-full", c.isOwnerAdmin ? "bg-grey-900 text-white" : "bg-grey-50 text-grey-600")}>{c.ownerEmail[0]?.toUpperCase()}</span>
                <div className="min-w-0">
                  <div className="ts-xs flex flex-wrap items-center gap-1.5 text-grey-400"><span className="text-grey-700">{c.ownerEmail}</span>{c.isOwnerAdmin && <Pill tone="purple" className="!h-5">Iris team</Pill>}· {ago(c.createdAt)}</div>
                  <p className="ts-sm mt-1 text-grey-800">{c.commentText}</p>
                </div>
              </div>
            ))}
          </div>
        ) : <p className="ts-sm text-grey-400">No comments yet.</p>}
      </PanelSection>
      <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) post.mutate(); }}>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment" className="min-h-20" aria-label="Comment" />
        <div className="flex justify-end"><Btn type="submit" variant="dark" disabled={!text.trim() || post.isPending}>Comment</Btn></div>
      </form>
    </div>
  );
}

function NewPanel({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const jobs = useQuery({ queryKey: ["jobs", "list", "feedback"], queryFn: () => api.jobs({ page: 1, limit: 50 }) });
  const [f, setF] = useState({ title: "", type: "bug" as Issue["type"], text: "", job: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const create = useMutation({
    mutationFn: () => api.createIssue({ title: f.title.trim(), type: f.type, text: f.text.trim(), jobApplicationId: f.job || undefined }),
    onSuccess: () => { toast("Posted. Thanks for telling us."); qc.invalidateQueries({ queryKey: ["issues"] }); onClose(); },
  });
  const err = (k: string) => errs[k] && <p className="ts-xs text-red-600">{errs[k]}</p>;
  return (
    <form className="flex flex-col gap-[22px] px-5 py-6" onSubmit={(e) => {
      e.preventDefault();
      const x: Record<string, string> = {};
      if (f.title.trim().length < 6) x.title = "Give it a short, clear title.";
      if (f.text.trim().length < 20) x.text = "Tell us a bit more: what happened, and what you expected.";
      setErrs(x); if (!Object.keys(x).length) create.mutate();
    }}>
      <div className="flex items-start gap-3">
        <div className="ts-md-bold min-w-0 flex-1 text-grey-900">New post</div>
        <IconBtn label="Close" onClick={onClose} className="size-7 [&_svg]:size-5"><I.Close /></IconBtn>
      </div>
      <PanelSection title="Type">
        <Tabs value={f.type} onChange={(t) => setF({ ...f, type: t })} tabs={[{ value: "bug", label: "Something's broken" }, { value: "feature_request", label: "An idea" }]} />
      </PanelSection>
      <PanelSection title="Title"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} aria-invalid={!!errs.title} autoFocus />{err("title")}</PanelSection>
      <PanelSection title="Details">
        <Textarea value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} className="min-h-36" aria-invalid={!!errs.text}
          placeholder={f.type === "bug" ? "What were you doing, what happened, and what did you expect?" : "What would you like Iris to do, and why?"} />{err("text")}
      </PanelSection>
      {f.type === "bug" && (
        <PanelSection title="Which application?">
          <Select label="Application" value={f.job} onChange={(job) => setF({ ...f, job })}
            options={[{ value: "", label: "None" }, ...(jobs.data?.data ?? []).map((j) => ({ value: j.id, label: `${j.jobTitle} · ${j.companyName}` }))]} />
          <p className="ts-xs text-grey-400">Linking it helps us see exactly what went wrong.</p>
        </PanelSection>
      )}
      <Rule />
      <div className="flex justify-end gap-2"><Btn variant="outline" onClick={onClose}>Cancel</Btn><Btn type="submit" variant="dark" disabled={create.isPending}>Post</Btn></div>
    </form>
  );
}

export default function Feedback() {
  const [p, setP] = useSearchParams();
  const openId = p.get("id");
  const setOpen = (id: string | null) => setP((x) => { id ? x.set("id", id) : x.delete("id"); return x; }, { replace: true });
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => { const t = setTimeout(() => setSearch(q), 300); return () => clearTimeout(t); }, [q]);
  const [state, setState] = useState<"open" | "resolved" | "all">("open");
  const [type, setType] = useState<"all" | Issue["type"]>("all");
  const vote = useVote();
  const { data, isPending } = useQuery({
    queryKey: ["issues", { search, type, state }],
    queryFn: () => api.issues({ page: 1, limit: 30, search, type: type === "all" ? undefined : type, resolved: state === "all" ? null : state === "resolved", sort: "upvotes_desc" }),
    placeholderData: keepPreviousData,
  });
  const rows = data?.data ?? [];
  const filtered = !!search || type !== "all" || state !== "open";

  return (
    <div className="flex min-h-full">
      <div className="min-w-0 flex-1">
        <Page title="Feedback" action={<Btn variant="outline" size="md" onClick={() => setOpen("new")}><I.Add />New post</Btn>}>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs value={state} onChange={setState} tabs={[{ value: "open", label: "Open" }, { value: "resolved", label: "Resolved" }, { value: "all", label: "All" }]} />
              <div className="flex items-center gap-2">
                <SearchBox value={q} onChange={setQ} placeholder="Search posts…" />
                <Tabs value={type} onChange={setType} tabs={[{ value: "all", label: "All types" }, { value: "bug", label: "Bugs" }, { value: "feature_request", label: "Ideas" }]} />
              </div>
            </div>
            {isPending ? <div className="grid gap-2"><Shimmer className="h-11" />{[0, 1, 2, 3].map((i) => <Shimmer key={i} className="h-[72px]" />)}</div>
              : !rows.length ? (
                <EmptyState art={filtered ? "pending" : "send"} title={filtered ? "No posts match" : "No feedback yet"} body="Found a bug or have an idea? Post it and others can vote."
                  action={<Btn variant="outline" size="md" onClick={() => setOpen("new")}><I.Add />New post</Btn>} />
              ) : (
                <div className="overflow-x-auto"><div className="min-w-[720px]">
                  <TableHead className={COLS}><span className="px-3">Votes</span><span className="px-3">Post</span><span className="px-3">Type</span><span className="px-3">Replies</span><span className="px-3 text-right">Posted</span></TableHead>
                  {rows.map((i) => (
                    <div key={i.id} role="button" tabIndex={0} onClick={() => setOpen(i.id)} onKeyDown={(e) => e.key === "Enter" && setOpen(i.id)}
                      className={cn(COLS, "h-[72px] cursor-pointer border-b border-grey-50 px-2 transition-colors hover:bg-grey-25", openId === i.id && "bg-grey-25")}>
                      <span className="px-3"><Vote count={i.upvoteCount} on={i.userUpvoted} onToggle={() => vote.mutate({ id: i.id, on: !i.userUpvoted })} /></span>
                      <div className="min-w-0 px-3">
                        <div className="ts-sm flex items-center gap-2 text-grey-900"><span className="truncate">{i.title}</span>{i.isResolved && <Pill tone="green" icon={<I.CheckCircle />}>Resolved</Pill>}</div>
                        <div className="ts-sm truncate text-grey-400">{i.summary}</div>
                      </div>
                      <span className="px-3"><Pill tone={TYPE[i.type].tone} icon={TYPE[i.type].icon}>{TYPE[i.type].label}</Pill></span>
                      <span className="ts-sm inline-flex items-center gap-1.5 px-3 tabular-nums text-grey-500 [&_svg]:size-4 [&_svg]:text-grey-400"><I.Comment />{i.commentCount}</span>
                      <span className="ts-sm whitespace-nowrap px-3 text-right text-grey-400">{ago(i.createdAt)}</span>
                    </div>
                  ))}
                </div></div>
              )}
          </div>
        </Page>
      </div>
      <SidePanel open={!!openId} label={openId === "new" ? "New post" : "Feedback post"}>
        {openId === "new" ? <NewPanel onClose={() => setOpen(null)} /> : openId && <IssuePanel key={openId} id={openId} onClose={() => setOpen(null)} />}
      </SidePanel>
    </div>
  );
}
