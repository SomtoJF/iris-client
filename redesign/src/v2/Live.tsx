// Watching Iris fill in one application, at /applications/:id/live. The company's form on the left, what Iris is
// typing on the right. You can step in three ways without stopping it for good: change any answer in the list,
// leave Iris a note, or take over the browser and hand it back. Nothing sends while you have control.
// The picture is the existing live-view URL (Kernel); the session state and actions are proposed API.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { TextMorph } from "torph/react";
import { toast } from "sonner";
import { api, type JobApplication, type LiveAction, type LiveSession } from "@/lib/api";
import { useAllJobs } from "./Overview";
import { Btn, cn, hostOf, IconBtn, JobTitle, Logo, Shimmer } from "./ui";
import { Input, Switch, Textarea } from "./form";
import * as I from "./icons";

/** `every`: how often to ask, in ms. The page follows closely; the panel card only needs a rough count. */
export function useLive(id: string, on: boolean, every: number) {
  const qc = useQueryClient();
  const key = ["live", id];
  const q = useQuery({ queryKey: key, queryFn: () => api.live(id), enabled: on, refetchInterval: (x) => (x.state.data?.state === "sent" ? false : every) });
  const act = useMutation({
    mutationFn: async (b: LiveAction) => { await qc.cancelQueries({ queryKey: key }); return api.liveAct(id, b); },
    onSuccess: (d) => qc.setQueryData(key, d),
    onError: () => toast.error("That didn't reach Iris. Try again."),
  });
  const sent = q.data?.state === "sent";
  useEffect(() => { if (sent) { qc.invalidateQueries({ queryKey: ["jobs"] }); qc.invalidateQueries({ queryKey: ["application-data", id] }); } }, [sent, id, qc]);
  return { s: q.data, error: q.isError, act: act.mutate, busy: act.isPending };
}
const filled = (s: LiveSession) => s.fields.filter((f, i) => f.value && i !== s.current).length;

/** In the application panel, while Iris is on the form. */
export function LiveCard({ app }: { app: JobApplication }) {
  const { s } = useLive(app.id, true, 2000);
  if (!s || s.state === "sent") return null;
  return (
    <div className="flex items-center gap-3 rounded-[10px] bg-purple-50 p-3">
      <span className="ts-sm min-w-0 flex-1 text-purple-600">
        {s.control === "you" ? "Paused. You have control" : s.state === "review" ? "Filled in, about to send" : <>Filling in question <span className="tabular-nums">{s.current + 1} of {s.fields.length}</span></>}
      </span>
      <Link to={`/applications/${app.id}/live`} className="ts-sm inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[10px] bg-grey-900 px-2.5 text-white transition-colors hover:bg-black [&_svg]:size-4"><I.Eye />Watch live</Link>
    </div>
  );
}

function Answer({ f, i, s, save }: { f: LiveSession["fields"][number]; i: number; s: LiveSession; save: (v: string) => void }) {
  const [edit, setEdit] = useState<string | null>(null);
  const row = useRef<HTMLLIElement>(null);
  const now = s.current === i && s.control === "iris", done = !!f.value && s.current !== i;
  // Follow along inside the list only, and never while you're editing.
  useEffect(() => {
    const el = row.current, box = el?.closest<HTMLElement>("[data-follow]");
    if (!now || !el || !box || box.querySelector("form")) return;
    box.scrollTo({ top: el.offsetTop - box.clientHeight / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [now]);
  if (edit !== null) return (
    <li ref={row}>
      <form className="flex flex-col gap-2 rounded-[10px] bg-grey-25 p-2" onSubmit={(e) => { e.preventDefault(); save(edit); setEdit(null); }} onKeyDown={(e) => e.key === "Escape" && setEdit(null)}>
        <label className="ts-sm flex flex-col gap-1.5 text-grey-900">{f.label}
          {f.long ? <Textarea autoFocus value={edit} onChange={(e) => setEdit(e.target.value)} /> : <Input autoFocus value={edit} onChange={(e) => setEdit(e.target.value)} />}
        </label>
        <div className="flex gap-2"><Btn type="submit" variant="dark" disabled={!edit.trim()}>Save</Btn><Btn variant="ghost" onClick={() => setEdit(null)}>Cancel</Btn></div>
      </form>
    </li>
  );
  return (
    <li ref={row} className={cn("group flex items-start gap-2 rounded-[10px] px-2 py-1.5 transition-colors", now ? "bg-purple-50" : "hover:bg-grey-25")}>
      <span className={cn("mt-0.5 [&_svg]:size-4", now ? "text-purple-400" : done ? "text-green-600" : "text-grey-200")}>{now ? <I.PencilAI /> : done ? <I.CheckFill /> : <I.CircleDash />}</span>
      <span className="ts-sm min-w-0 flex-1">
        <span className={cn("block", f.value || now ? "text-grey-500" : "text-grey-300")}>{f.label}{f.by === "you" && <span className="text-purple-400"> · changed by you</span>}</span>
        {f.value && <span className="line-clamp-3 break-words text-grey-900">{f.value}</span>}
      </span>
      <IconBtn label={`Change ${f.label}`} data-tip={undefined} onClick={() => setEdit(f.value)} className="opacity-0 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"><I.PencilAI /></IconBtn>
    </li>
  );
}

function Session({ app }: { app: JobApplication }) {
  const { s, error, act, busy } = useLive(app.id, true, 400);
  const view = useQuery({ queryKey: ["live-view", app.id], queryFn: () => api.liveView(app.id), staleTime: Infinity });
  const [note, setNote] = useState("");
  if (!s) return error ? <p className="ts-sm text-grey-500">Couldn't reach the live view. <Link to="/applications" className="text-purple-400">Back to Applications</Link></p> : <Shimmer className="min-h-0 flex-1" />;
  const mine = s.control === "you", sent = s.state === "sent", all = filled(s) === s.fields.length;
  const line = sent ? `Sent to ${app.companyName}` : mine ? "You have control. Iris is waiting" : s.state === "filling" ? "Iris is filling this in" : s.askFirst ? "Ready to send. Check it over first" : "Everything is filled in";

  return (
    <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <section aria-label="Live browser" className={cn("flex min-h-[420px] flex-col overflow-hidden rounded-[16px] border transition-[border-color,box-shadow]", mine ? "border-purple-300 ring-[3px] ring-purple-50" : "border-grey-100")}>
        <div className="flex h-11 shrink-0 items-center gap-2 border-b border-grey-100 bg-grey-25 px-3">
          <I.Lock className="size-4 shrink-0 text-grey-400" />
          <span className="ts-sm min-w-0 flex-1 truncate text-grey-600">{hostOf(app.url)}</span>
          {!sent && (mine
            ? <Btn variant="dark" disabled={busy} onClick={() => act({ action: "return" })}><I.Play />Hand back to Iris</Btn>
            : <Btn variant="outline" disabled={busy} onClick={() => act({ action: "take" })}><I.Pause />Take over</Btn>)}
        </div>
        {/* Watching is look-only: the page can't be clicked, tabbed into or typed in until you take over. */}
        {view.data ? <iframe title={`${app.companyName} application form`} src={view.data.url} inert={!mine && !sent} className="min-h-0 w-full flex-1 bg-white" /> : <Shimmer className="flex-1" />}
      </section>

      <aside aria-label="What Iris is doing" className="flex min-h-0 flex-col gap-4 rounded-[20px] bg-grey-25 p-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3" role="status"><span className="ts-md-bold text-grey-900">{line}</span></div>
          <div className="flex items-center gap-3">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-grey-100"><div className="h-full origin-left rounded-full bg-purple-400 transition-transform duration-300 ease-out" style={{ transform: `scaleX(${filled(s) / s.fields.length})` }} /></div>
            <span className="ts-sm tabular-nums text-grey-500">{filled(s)} of {s.fields.length}</span>
          </div>
          {!sent && s.state === "review" && (
            <div className="flex items-center gap-2">
              <Btn variant="dark" disabled={busy || !all} onClick={() => act({ action: "send" })}><I.SendIcon /><TextMorph>{s.sendIn !== null ? `Send now (${s.sendIn})` : "Send application"}</TextMorph></Btn>
              {s.sendIn !== null && <Btn variant="outline" onClick={() => act({ action: "ask", on: true })}>Wait</Btn>}
            </div>
          )}
          {sent && <Link to={`/applications?id=${app.id}`} className="ts-sm text-purple-400 hover:text-purple-500">See the application</Link>}
        </div>

        <ol data-follow className="relative -mx-2 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto max-lg:max-h-[360px]">
          {s.fields.map((f, i) => <Answer key={f.label} f={f} i={i} s={s} save={(value) => act({ action: "field", index: i, value })} />)}
        </ol>

        {!sent && (
          <div className="flex flex-col gap-3 border-t border-grey-100 pt-4">
            <label className="ts-sm flex items-center gap-3 text-grey-900"><span className="flex-1">Ask me before sending</span><Switch label="Ask me before sending" checked={s.askFirst} onChange={(on) => act({ action: "ask", on })} /></label>
            {s.notes.map((n) => <p key={n.at} className="ts-sm flex gap-2 rounded-[10px] bg-white px-3 py-2 text-grey-600"><I.Comment className="mt-0.5 size-4 shrink-0" />{n.text}</p>)}
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (note.trim()) { act({ action: "note", text: note.trim() }); setNote(""); } }}>
              <Input aria-label="Tell Iris something" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Tell Iris something, e.g. keep it short" />
              <Btn type="submit" size="md" variant="outline" aria-label="Send note" disabled={!note.trim()}><I.SendIcon /></Btn>
            </form>
          </div>
        )}
      </aside>
    </div>
  );
}

export default function Live() {
  const { id = "" } = useParams();
  const { data: jobs, isPending } = useAllJobs();
  // Kept from the first render, so the page doesn't bounce when the status turns to Applied.
  const first = useRef<string | null>(null);
  const app = jobs?.data.find((j) => j.id === id);
  if (app && !first.current) first.current = app.status;
  if (!isPending && (!app || first.current !== "processing")) return <Navigate to={app ? `/applications?id=${id}` : "/applications"} replace />;
  return (
    <div className="flex min-h-svh flex-col gap-6 px-5 py-6 sm:px-10 sm:py-8 lg:h-svh">
      <div className="flex min-h-9 items-center gap-3">
        <Link to={`/applications?id=${id}`} aria-label="Back to Applications" data-tip="Back" className="grid size-8 shrink-0 place-items-center rounded-[8px] text-grey-500 transition-colors hover:bg-grey-50 hover:text-grey-900 [&_svg]:size-5"><I.ArrowLeft /></Link>
        {app && <><Logo name={app.companyName} url={app.url} /><div className="min-w-0"><JobTitle title={app.jobTitle} company={app.companyName} size="md" /></div></>}
      </div>
      {app ? <Session app={app} /> : <Shimmer className="flex-1" />}
    </div>
  );
}
