import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, CalendarDays, Chrome, CircleDot, Copy, FileText, Link2, MessageSquareText, RotateCcw, Trash2, CircleSlash } from "@/ui/icons";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { API, api, type JobApplication, type ResponseStatus } from "@/lib/api";
import { fileSize, timeAgo } from "@/lib/format";
import { inFlight, needsYou, RESPONSE, RESPONSE_TONE, STATUS, STATUS_TONE } from "@/lib/status";
import { useResumes } from "@/components/resumes";
import { Button, CompanyBadge, Dot, Field, Input, Menu, MenuItem, MenuLabel, Pill, Select, Sheet, Skeleton, Textarea } from "@/ui";

function Prop({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="grid min-h-9 grid-cols-[136px_1fr] items-center gap-3 text-[13.5px]">
      <span className="flex items-center gap-2 text-ink/50 [&_svg]:size-[18px] [&_svg]:text-ink/40">{icon}{label}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function useJobMutations() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["jobs"] });
  return {
    respond: useMutation({ mutationFn: (p: { id: string; r: ResponseStatus }) => api.patchJob(p.id, { responseStatus: p.r }), onSuccess: refresh }),
    retry: useMutation({ mutationFn: (id: string) => api.retryJob(id), onSuccess: () => { refresh(); toast.success("Trying again"); } }),
    cancel: useMutation({ mutationFn: (p: { id: string; reason?: string }) => api.cancelJob(p.id, p.reason), onSuccess: () => { refresh(); toast.success("Application cancelled"); } }),
    remove: useMutation({ mutationFn: (id: string) => api.deleteJob(id), onSuccess: () => { refresh(); toast.success("Removed from your tracker"); } }),
  };
}

export function ResponseMenu({ app, onPick }: { app: JobApplication; onPick: (r: ResponseStatus) => void }) {
  const cur = RESPONSE[app.responseStatus];
  return (
    <Menu trigger={({ toggle }) => (
      <button type="button" onClick={(e) => { e.stopPropagation(); toggle(); }}
        className="rounded-md transition-opacity hover:opacity-80">
        <Pill tone={RESPONSE_TONE[app.responseStatus]}><Dot color={cur.color} className="size-1.5 rounded-full" />{cur.label}</Pill>
      </button>
    )}>
      {(close) => (
        <>
          <MenuLabel>Did they reply?</MenuLabel>
          {(Object.keys(RESPONSE) as ResponseStatus[]).map((r, i) => (
            <MenuItem key={r} active={r === app.responseStatus} hint={i + 1} icon={<Dot color={RESPONSE[r].color} className="rounded-full" />}
              onClick={() => { close(); onPick(r); }}>{RESPONSE[r].label}</MenuItem>
          ))}
        </>
      )}
    </Menu>
  );
}

function NeedsYou({ app }: { app: JobApplication }) {
  const qc = useQueryClient();
  const { data, isPending } = useQuery({ queryKey: ["user-action", app.id], queryFn: () => api.userAction(app.id), enabled: app.status === "blocked" });
  const [vals, setVals] = useState<Record<string, string>>({});
  const submit = useMutation({
    mutationFn: () => api.submitUserAction(app.id, data!.id, data!.layout.map((f) => ({ field_name: f.field_name, value: vals[f.field_name] ?? "" }))),
    onSuccess: () => { toast.success("Sent. Iris is picking it back up."); qc.invalidateQueries({ queryKey: ["jobs"] }); },
  });
  if (app.status === "halted") return (
    <div className="rounded-2xl bg-warn/[0.08] p-4 text-[14px]">
      <div className="text-[#8a4f12]">Iris paused this application</div>
      <p className="mt-1 text-ink/65">{app.haltReason ?? STATUS.halted.hint}</p>
    </div>
  );
  return (
    <div className="rounded-2xl border border-warn/30 bg-warn/[0.06] p-4">
      <div className="text-[14px] text-[#8a4f12]">One question before Iris can finish</div>
      {isPending ? <div className="mt-3 space-y-2"><Skeleton className="w-2/3" /><Skeleton className="h-10 rounded-xl" /></div> : data && (
        <form className="mt-3 grid gap-4" onSubmit={(e) => { e.preventDefault(); submit.mutate(); }}>
          <p className="text-[14px] text-ink/65">{data.action_details}</p>
          {data.layout.map((f) => (
            <Field key={f.field_name} label={f.field_name} hint={f.description ?? undefined}>
              {f.component === "radio" || f.component === "select" ? (
                <div className="flex flex-wrap gap-2">
                  {f.options?.map((o) => (
                    <button key={o} type="button" aria-pressed={vals[f.field_name] === o} onClick={() => setVals((v) => ({ ...v, [f.field_name]: o }))}
                      className={`h-8 rounded-full border px-3.5 text-[13.5px] transition-colors ${vals[f.field_name] === o ? "border-iris bg-iris-soft text-iris-ink" : "border-line-2 bg-card hover:bg-sunk"}`}>{o}</button>
                  ))}
                </div>
              ) : f.component === "textarea" ? (
                <Textarea value={vals[f.field_name] ?? ""} onChange={(e) => setVals((v) => ({ ...v, [f.field_name]: e.target.value }))} />
              ) : (
                <Input value={vals[f.field_name] ?? ""} onChange={(e) => setVals((v) => ({ ...v, [f.field_name]: e.target.value }))} />
              )}
            </Field>
          ))}
          <Button type="submit" loading={submit.isPending} className="justify-self-start">Send to Iris</Button>
        </form>
      )}
    </div>
  );
}

function Submitted({ id }: { id: string }) {
  const { data, isPending } = useQuery({ queryKey: ["application-data", id], queryFn: () => api.applicationData(id) });
  const [tab, setTab] = useState<"answers" | "letter">("answers");
  if (isPending) return <div className="space-y-3"><Skeleton className="w-1/3" /><Skeleton className="h-16 rounded-xl" /><Skeleton className="h-16 rounded-xl" /></div>;
  if (!data) return null;
  return (
    <div>
      <div className="mb-3 flex items-center gap-4 border-b border-line text-[14px]">
        {(["answers", "letter"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t}
            className={`relative -mb-px pb-2.5 ${tab === t ? "text-ink" : "text-ink/45 hover:text-ink"}`}>
            {t === "answers" ? `Answers · ${data.questions.length}` : "Cover letter"}
            {tab === t && <motion.span layoutId="sub-tab" className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-ink" />}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={tab} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          {tab === "answers" ? (
            <dl className="grid grid-cols-1 gap-4">
              {data.questions.map((q) => (
                <div key={q.question}>
                  <dt className="text-[13px] text-ink/50">{q.question}{q.is_optional && <span className="text-ink/30"> · optional</span>}</dt>
                  <dd className="mt-1 text-[14px] leading-[1.55]">{q.answer}</dd>
                </div>
              ))}
            </dl>
          ) : data.cover_letter ? (
            <div className="relative">
              <button type="button" onClick={() => { navigator.clipboard.writeText(data.cover_letter!); toast.success("Copied"); }}
                className="absolute right-0 top-0 inline-flex items-center gap-1 text-[13px] text-ink/45 hover:text-ink"><Copy className="size-3.5" />Copy</button>
              <p className="whitespace-pre-line pr-14 text-[14px] leading-[1.65] text-ink/80">{data.cover_letter}</p>
            </div>
          ) : <p className="text-[14px] text-ink/50">No cover letter was needed.</p>}
        </motion.div>
      </AnimatePresence>
      <div className="mt-6 flex items-center gap-3 rounded-xl bg-sunk px-3.5 py-3 text-[14px]">
        <FileText className="size-4 text-ink/45" />
        <span className="min-w-0 flex-1 truncate">{data.resume.displayName || data.resume.fileName}</span>
        <span className="text-[13px] text-ink/45">{fileSize(data.resume.fileSize)}</span>
      </div>
    </div>
  );
}

export function ApplicationSheet({ app, onClose }: { app: JobApplication | null; onClose: () => void }) {
  const m = useJobMutations();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [reason, setReason] = useState("");
  return (
    <Sheet open={!!app} onClose={() => { setConfirmCancel(false); onClose(); }} title={app ? `${app.jobTitle} · ${app.companyName}` : ""}>
      {app && (
        <div className="px-5 py-5">
          <div className="flex items-start gap-3">
            <CompanyBadge name={app.companyName} url={app.url} size={40} />
            <div className="min-w-0">
              <h2 className="text-[20px] font-semibold leading-[1.3] tracking-[-0.02em]">{app.jobTitle}</h2>
              <a href={app.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13.5px] text-ink/50 hover:text-ink">
                {app.companyName}<ArrowUpRight className="size-3.5" />
              </a>
            </div>
          </div>

          <div className="mt-6 text-[13.5px] text-ink/45">Details</div>
          <div className="mt-1.5">
            <Prop icon={<CircleDot />} label="Status"><Pill caps tone={STATUS_TONE[app.status]} icon={STATUS[app.status].icon}>{STATUS[app.status].label}</Pill></Prop>
            <Prop icon={<MessageSquareText />} label="Reply"><ResponseMenu app={app} onPick={(r) => m.respond.mutate({ id: app.id, r })} /></Prop>
            <Prop icon={<CalendarDays />} label={app.appliedAt ? "Applied" : "Added"}>{timeAgo(app.appliedAt ?? app.createdAt)}</Prop>
            <Prop icon={app.appliedUsingExtension ? <Chrome /> : <Link2 />} label="Applied with">{app.appliedUsingExtension ? "Chrome extension" : "Iris"}</Prop>
          </div>

          {(app.failureReason || app.cancellationReason) && (
            <p className="mt-4 rounded-xl bg-sunk p-3.5 text-[14px] text-ink/70">{app.failureReason ?? app.cancellationReason}</p>
          )}

          {needsYou(app.status) && <div className="mt-5"><NeedsYou app={app} /></div>}

          {app.status === "processing" && (
            <div className="mt-5 overflow-hidden rounded-2xl border border-line">
              <div className="flex items-center gap-2 border-b border-line bg-sunk px-3 py-2 text-[13px] text-ink/55">
                <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-iris/60" /><span className="relative size-2 rounded-full bg-iris" /></span>
                Live: Iris is filling in the form
              </div>
              <LiveView id={app.id} />
            </div>
          )}

          {app.hasApplicationData && <div className="mt-7"><Submitted id={app.id} /></div>}

          <div className="mt-8 flex flex-wrap gap-2 border-t border-line pt-5">
            {(app.status === "failed" || app.status === "cancelled" || app.status === "halted") && (
              <Button variant="outline" size="sm" loading={m.retry.isPending} onClick={() => m.retry.mutate(app.id)}><RotateCcw />Try again</Button>
            )}
            {inFlight(app.status) && !confirmCancel && <Button variant="outline" size="sm" onClick={() => setConfirmCancel(true)}><CircleSlash />Cancel application</Button>}
            <Button variant="ghost" size="sm" loading={m.remove.isPending} onClick={() => { m.remove.mutate(app.id); onClose(); }}><Trash2 />Remove</Button>
          </div>
          {confirmCancel && (
            <form className="mt-4 grid gap-3 rounded-2xl bg-sunk p-4" onSubmit={(e) => { e.preventDefault(); m.cancel.mutate({ id: app.id, reason }); setConfirmCancel(false); onClose(); }}>
              <Field label="Why are you cancelling?" optional><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Not relocating after all" autoFocus /></Field>
              <div className="flex gap-2"><Button type="submit" variant="danger" size="sm">Cancel application</Button><Button variant="ghost" size="sm" onClick={() => setConfirmCancel(false)}>Keep going</Button></div>
            </form>
          )}
        </div>
      )}
    </Sheet>
  );
}

function LiveView({ id }: { id: string }) {
  const { data, isPending } = useQuery({ queryKey: ["live-view", id], queryFn: () => fetch(`${API}/jobs/${id}/live-view`, { credentials: "include" }).then((r) => r.json()).then((r) => r.data as { url: string }) });
  if (isPending) return <Skeleton className="aspect-video rounded-none" />;
  return <iframe title="Live view of the application" src={data?.url} className="aspect-video w-full bg-sunk" />;
}

/** Apply to a role from anywhere: paste the link, pick a resume. */
export function ApplyByLink({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: resumes } = useResumes();
  const [url, setUrl] = useState("");
  const [resumeId, setResumeId] = useState("");
  const [err, setErr] = useState("");
  const apply = useMutation({
    mutationFn: () => api.apply(url.trim(), resumeId || undefined),
    onSuccess: () => { toast.success("Added. Iris is on it."); qc.invalidateQueries({ queryKey: ["jobs"] }); setUrl(""); onClose(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't start that application"),
  });
  return (
    <Sheet open={open} onClose={onClose} title="Apply by link" width={460}>
      <form className="grid grid-cols-1 gap-5 p-5" onSubmit={(e) => {
        e.preventDefault();
        try { const u = new URL(url.trim()); if (!/^https?:$/.test(u.protocol)) throw 0; setErr(""); apply.mutate(); } catch { setErr("Paste the full link to the job posting."); }
      }}>
        <p className="text-[14px] text-ink/55">Found a role somewhere else? Paste the posting and Iris runs the same application.</p>
        <Field label="Job link" htmlFor="job-url" error={err}><Input id="job-url" type="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} aria-invalid={!!err} autoFocus /></Field>
        <Field label="Resume" htmlFor="job-resume" hint="Leave on default to use the one marked Default.">
          <Select id="job-resume" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
            <option value="">Default resume</option>
            {resumes?.map((r) => <option key={r.id} value={r.id}>{r.displayName || r.fileName}</option>)}
          </Select>
        </Field>
        <Button type="submit" size="lg" loading={apply.isPending}>Start application</Button>
      </form>
    </Sheet>
  );
}
