// Not in the Figma: "Add a role" for jobs found outside Matches. Two ways in: paste the posting's link, or paste
// the description itself (for postings behind a login, PDFs, or text a recruiter sent). Replaces the old link-only
// sheet. A landscape window: the two ways in on the left, the form on the right.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useResumes } from "@/components/resumes";
import { Btn } from "./ui";
import { Input, Note, Textarea } from "./form";
import { AUTO, ResumeSelect } from "./pickers";
import { CloseBtn, Modal, ModalNav } from "./modal";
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
  return <Modal open={open} onClose={onClose} label="Apply" className="sm:h-[600px]"><ApplyForm onClose={onClose} /></Modal>;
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
  const [picked, setPicked] = useState<string | null>(null);
  const [moved, setMoved] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});

  // Automatic unless you've told Iris in Settings to always send one resume. Changing it here is for this role only.
  const active = resumes?.find((r) => r.isActive) ?? resumes?.[0];
  const resume = picked ?? (auto.data?.pickBestResume === false ? active?.id ?? AUTO : AUTO);

  const apply = useMutation({
    mutationFn: () => api.apply(url.trim(), resume,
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

  const go = (v: Mode) => { setMode(v); setErrs({}); setMoved(false); };
  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col sm:flex-row">
      <ModalNav title="Apply" value={mode} onChange={go} items={[{ value: "link", label: "Paste a link", icon: <I.Link2 /> }, { value: "text", label: "Paste the description", icon: <I.Document2 /> }]} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex items-start justify-between gap-4 px-6 pb-2 pt-5 max-sm:absolute max-sm:right-3 max-sm:top-3 max-sm:p-0">
        <div className="flex flex-col gap-1 max-sm:hidden">
          <h3 className="ts-lg text-grey-900">{mode === "link" ? "Paste a link" : "Paste the description"}</h3>
          <p className="ts-sm text-grey-400">{mode === "link" ? "Iris opens the posting, reads it and fills in the form." : "For a posting behind a login, a PDF, or text a recruiter sent."}</p>
        </div>
        <CloseBtn onClose={onClose} />
      </header>

      <div key={mode} className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-4 max-sm:px-5">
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
            <Note>That looked like a description, so it's here instead of the link field.</Note>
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
              placeholder="About the role, what you'll do, what we're looking for…" className="min-h-28" />
          </Field>
          <Field label="Where to apply" optional htmlFor={`${id}-url`} error={errs.url}
            hint="Without a link, Iris tracks the role and gets your resume, cover letter and answers ready for you to send.">
            <Input id={`${id}-url`} icon={<I.Link2 />} type="url" inputMode="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} aria-invalid={!!errs.url} />
          </Field>
        </>}

        <Field label="Resume" htmlFor={`${id}-resume`}
          hint={resumes?.length ? undefined : "Upload a resume in Settings first."}>
          <ResumeSelect id={`${id}-resume`} value={resume} onChange={setPicked} resumes={resumes} />
        </Field>
      </div>

      <footer className="flex items-center justify-end gap-2 px-6 pb-5 pt-3 max-sm:px-5">
        <Btn variant="ghost" size="md" onClick={onClose}>Cancel</Btn>
        <Btn variant="dark" size="md" type="submit" disabled={apply.isPending}>
          {apply.isPending && <I.Loading className="animate-spin" />}{mode === "text" && !url.trim() ? "Add role" : "Start application"}
        </Btn>
      </footer>
      </div>
    </form>
  );
}
