// Not in the Figma: "Add a role" for jobs found outside Matches. Two ways in: paste the posting's link, or paste
// the description itself (for postings behind a login, PDFs, or text a recruiter sent). Replaces the old link-only
// sheet.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useResumes } from "@/components/resumes";
import { Btn, cn, IconBtn } from "./ui";
import { Input, Select, Textarea } from "./form";
import * as I from "./icons";

type Mode = "link" | "text";
const isUrl = (s: string) => { try { return /^https?:$/.test(new URL(s.trim()).protocol); } catch { return false; } };

function Field({ label, hint, error, optional, htmlFor, children }: { label: string; hint?: ReactNode; error?: string; optional?: boolean; htmlFor: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="ts-sm flex items-baseline gap-1.5 text-grey-900">{label}{optional && <span className="ts-xs text-grey-400">Optional</span>}</label>
      {children}
      {error ? <p className="ts-xs text-red-600">{error}</p> : hint && <p className="ts-xs text-grey-400">{hint}</p>}
    </div>
  );
}

export function ApplySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="v2 fixed inset-0 z-50 grid place-items-center p-4">
          <motion.div className="absolute inset-0 bg-black/15" onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.18 }} />
          <motion.div role="dialog" aria-modal="true" aria-labelledby="apply-title"
            className="relative flex max-h-[calc(100svh-32px)] w-full max-w-[520px] flex-col overflow-hidden rounded-[16px] bg-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.25),0_0_0_1px_rgba(0,0,0,0.05)]"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}>
            <ApplyForm onClose={onClose} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function ApplyForm({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const id = useId();
  const { data: resumes } = useResumes();
  const auto = useQuery({ queryKey: ["autopilot"], queryFn: api.autopilot });
  const [mode, setMode] = useState<Mode>("link");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [text, setText] = useState("");
  const [resumeId, setResumeId] = useState("");
  const [moved, setMoved] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});

  const many = (resumes?.length ?? 0) > 1;
  const best = many && (auto.data?.pickBestResume ?? true);
  const active = resumes?.find((r) => r.isActive) ?? resumes?.[0];
  const name = (r?: { displayName?: string; fileName: string }) => r ? r.displayName || r.fileName : "";

  const apply = useMutation({
    mutationFn: () => api.apply(url.trim(), resumeId || undefined,
      mode === "text" ? { jobTitle: title.trim(), companyName: company.trim(), jobDescription: text.trim() } : { jobTitle: title.trim() || undefined }),
    onSuccess: () => {
      toast(mode === "text" && !url.trim() ? `Added ${title.trim()}. Iris is getting your resume and answers ready.` : `Added${title.trim() ? ` ${title.trim()}` : ""}. Iris is on it.`);
      qc.invalidateQueries({ queryKey: ["jobs"] });
      onClose();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't add that role"),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (mode === "link" && !isUrl(url)) next.url = "Paste the full link to the posting, starting with https://";
    if (mode === "text") {
      if (!title.trim()) next.title = "Add the job title.";
      if (!company.trim()) next.company = "Add the company.";
      if (text.trim().length < 40) next.text = "Paste the full description so Iris can match your resume.";
      if (url.trim() && !isUrl(url)) next.url = "That doesn't look like a link. Leave it empty if you don't have one.";
    }
    setErrs(next);
    if (!Object.keys(next).length) apply.mutate();
  }

  // Pasting a description into the link field is an easy slip: move it to the description and switch modes.
  function onLinkPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text");
    if (isUrl(pasted) || pasted.trim().length < 60) return;
    e.preventDefault();
    setText(pasted.trim());
    setMoved(true);
    setMode("text");
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-col">
      <header className="flex items-start justify-between gap-4 px-5 pb-4 pt-5">
        <div className="flex flex-col gap-1">
          <h2 id="apply-title" className="ts-md-bold text-grey-900">Add a role</h2>
          <p className="ts-sm text-grey-500">Found a job somewhere else? Iris applies the same way it does for matches.</p>
        </div>
        <IconBtn label="Close" kbd="Esc" onClick={onClose} className="size-7 [&_svg]:size-5"><I.Close /></IconBtn>
      </header>

      <div className="px-5">
        <div role="radiogroup" aria-label="How to add it" className="grid grid-cols-2 gap-1 rounded-[10px] bg-grey-50 p-[3px]">
          {([["link", "Paste a link", <I.Link2 key="l" />], ["text", "Paste the description", <I.Document2 key="d" />]] as const).map(([v, label, icon]) => (
            <button key={v} type="button" role="radio" aria-checked={mode === v} onClick={() => { setMode(v); setErrs({}); setMoved(false); }}
              className={cn("ts-sm flex h-8 items-center justify-center gap-1.5 rounded-[8px] transition-colors [&_svg]:size-4",
                mode === v ? "bg-white text-grey-900 shadow-[0_1px_2px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.04)]" : "text-grey-500 hover:text-grey-900")}>
              {icon}{label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-5 py-5">
        {mode === "link" ? <>
          <Field label="Job link" htmlFor={`${id}-url`} error={errs.url} hint="LinkedIn, Greenhouse, Lever, Workable, a company careers page…">
            <Input autoFocus id={`${id}-url`} icon={<I.Link2 />} type="url" inputMode="url" placeholder="https://" value={url}
              onChange={(e) => setUrl(e.target.value)} onPaste={onLinkPaste} aria-invalid={!!errs.url} />
          </Field>
          <Field label="Job title" optional htmlFor={`${id}-title`} hint="Iris reads it from the posting. Add it if the page needs you signed in.">
            <Input id={`${id}-title`} placeholder="Product Designer" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
        </> : <>
          {moved && (
            <p className="ts-xs flex items-center gap-1.5 rounded-[8px] bg-purple-50 px-2.5 py-2 text-purple-600 [&_svg]:size-3.5">
              <I.Information />That looked like a description, so it's here instead of the link field.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Job title" htmlFor={`${id}-title`} error={errs.title}>
              <Input autoFocus id={`${id}-title`} placeholder="Product Designer" value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errs.title} />
            </Field>
            <Field label="Company" htmlFor={`${id}-co`} error={errs.company}>
              <Input id={`${id}-co`} icon={<I.Building />} placeholder="Linear" value={company} onChange={(e) => setCompany(e.target.value)} aria-invalid={!!errs.company} />
            </Field>
          </div>
          <Field label="Job description" htmlFor={`${id}-text`} error={errs.text} hint="Paste the whole posting. Iris uses it to pick your resume and answer the questions.">
            <Textarea id={`${id}-text`} value={text} onChange={(e) => setText(e.target.value)} aria-invalid={!!errs.text}
              placeholder="About the role, what you'll do, what we're looking for…" className="min-h-40" />
          </Field>
          <Field label="Where to apply" optional htmlFor={`${id}-url`} error={errs.url}
            hint="Without a link, Iris tracks the role and gets your resume, cover letter and answers ready for you to send.">
            <Input id={`${id}-url`} icon={<I.Link2 />} type="url" inputMode="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} aria-invalid={!!errs.url} />
          </Field>
        </>}

        <Field label="Resume" htmlFor={`${id}-resume`}
          hint={best ? "Iris compares the posting with your resumes and sends the closest fit." : resumes?.length ? undefined : "Upload a resume in Settings first."}>
          <Select id={`${id}-resume`} value={resumeId} onChange={(e) => setResumeId(e.target.value)} disabled={!resumes?.length}>
            <option value="">{best ? "Best fit for this role" : active ? `${name(active)} (default)` : "No resume yet"}</option>
            {resumes?.filter((r) => best || r !== active).map((r) => <option key={r.id} value={r.id}>{name(r)}{r.isActive ? " (default)" : ""}</option>)}
          </Select>
        </Field>
      </div>

      <footer className="flex items-center justify-end gap-2 border-t border-grey-50 px-5 py-4">
        <Btn variant="ghost" size="md" onClick={onClose}>Cancel</Btn>
        <Btn variant="dark" size="md" type="submit" disabled={apply.isPending}>
          {apply.isPending && <I.Loading className="animate-spin" />}{mode === "text" && !url.trim() ? "Add role" : "Start application"}
        </Btn>
      </footer>
    </form>
  );
}
