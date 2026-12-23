import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import * as I from "@/components/redesign/icons";
import { Btn, Pill } from "@/components/redesign/ui";
import { usePageTitle } from "@/hooks/page-title";
import { cn } from "@/lib/utils";
import { queryKeys } from "@/querykeyfactory";
import { getCurrentUser } from "@/services/auth";
import { deleteResume, fetchResumes, getResumeDownloadUrl, setResumeAsActive, uploadResume, type Resume } from "@/services/resume";
import { OnboardingFrame, OnboardingLoading } from "../onboarding-layout";

const ALLOWED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const MAX_SIZE = 2 * 1024 * 1024;

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ResumeDropzone({ uploading, disabled, onFile }: {
  uploading: boolean;
  disabled: boolean;
  onFile: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function take(file?: File) {
    if (!file || disabled) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Only PDF, DOC, and DOCX files are allowed");
      return;
    }
    if (file.size > MAX_SIZE) {
      toast.error("File size must be 2 MB or less");
      return;
    }
    onFile(file);
  }

  return (
    <div>
      <input ref={input} type="file" accept=".pdf,.doc,.docx" hidden disabled={disabled}
        onChange={(event) => {
          take(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }} />
      <button type="button" disabled={disabled} aria-busy={uploading} onClick={() => input.current?.click()}
        onDragOver={(event) => { event.preventDefault(); if (!disabled) setDragging(true); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
        onDrop={(event) => { event.preventDefault(); setDragging(false); take(event.dataTransfer.files[0]); }}
        className={cn("flex w-full flex-col items-center rounded-[16px] border border-dashed p-8 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 disabled:cursor-default",
          dragging ? "border-purple-400 bg-purple-50" : "border-grey-200 bg-grey-25 enabled:hover:border-purple-300 enabled:hover:bg-purple-50")}>
        <span className="mb-3 grid size-10 place-items-center rounded-[10px] bg-white text-purple-400 ring-1 ring-grey-50">
          {uploading ? <I.Loading aria-hidden className="size-5 motion-safe:animate-spin" /> : <I.Upload aria-hidden className="size-5" />}
        </span>
        <span className="ts-sm text-grey-900">{uploading ? "Uploading your resume" : "Click to upload or drag it here"}</span>
        <span className="ts-xs mt-1 text-grey-400">PDF, DOC or DOCX, up to 2 MB</span>
      </button>
    </div>
  );
}

async function downloadResume(resume: Resume) {
  const url = await getResumeDownloadUrl(resume.id);
  const link = document.createElement("a");
  link.href = url;
  link.download = resume.fileName;
  link.click();
}

const resumeActions = {
  activate: { run: (resume: Resume) => setResumeAsActive(resume.id), error: "Failed to set resume as active", success: "Resume set as active" },
  download: { run: downloadResume, error: "Failed to download resume", success: "" },
  delete: { run: (resume: Resume) => deleteResume(resume.id), error: "Failed to delete resume", success: "Resume deleted successfully" },
};

type ResumeAction = keyof typeof resumeActions;

function ResumeRow({ resume, busy, onAction }: { resume: Resume; busy: boolean; onAction: (action: ResumeAction) => void }) {
  const name = resume.displayName ?? resume.fileName;
  return (
    <li className="flex flex-wrap items-center gap-3 border-b border-grey-50 px-1 py-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-grey-50 text-grey-500">
        <I.Document3 aria-hidden className="size-[18px]" />
      </span>
      <div className="min-w-[120px] flex-1">
        <div className="ts-sm flex min-w-0 items-center gap-2 text-grey-900">
          <span className="truncate">{name}</span>
          {resume.isActive && <Pill tone="green">Default</Pill>}
        </div>
        <div className="ts-xs text-grey-400">{formatFileSize(resume.fileSize)}</div>
      </div>
      <div className="ml-auto flex items-center gap-1">
        {!resume.isActive && <Btn variant="outline" size="sm" disabled={busy} onClick={() => onAction("activate")}>Set as default</Btn>}
        <Btn variant="ghost" size="sm" title="Download" aria-label={`Download ${name}`} disabled={busy} onClick={() => onAction("download")}><I.Download /></Btn>
        <Btn variant="ghost" size="sm" title="Delete" aria-label={`Delete ${name}`} disabled={busy} onClick={() => onAction("delete")}><I.Delete2 /></Btn>
      </div>
    </li>
  );
}

export default function ResumeOnboardingPage() {
  usePageTitle("Upload Resume");
  const navigate = useNavigate();
  const client = useQueryClient();
  const resumes = useQuery({ queryKey: queryKeys.resume.all, queryFn: fetchResumes });
  const upload = useMutation({
    mutationFn: (file: File) => uploadResume(file, true),
    onSuccess: async (resume) => {
      client.setQueryData<Resume[]>(queryKeys.resume.all, (list) => [...(list ?? []).filter((item) => item.id !== resume.id), resume]);
      await client.invalidateQueries({ queryKey: queryKeys.resume.all });
      toast.success("Resume uploaded");
    },
    onError: (error) => toast.error(error.message || "Failed to upload resume"),
  });
  const manage = useMutation({
    mutationFn: ({ action, resume }: { action: ResumeAction; resume: Resume }) => resumeActions[action].run(resume),
    onSuccess: async (_, { action, resume }) => {
      if (action === "delete") {
        client.setQueryData<Resume[]>(queryKeys.resume.all, (list) => list?.filter((item) => item.id !== resume.id));
      }
      if (action !== "download") await client.invalidateQueries({ queryKey: queryKeys.resume.all });
      const message = resumeActions[action].success;
      if (message) toast.success(message);
    },
    onError: (error, { action }) => toast.error(error.message || resumeActions[action].error),
  });
  const continueToProfile = useMutation({
    mutationFn: async () => {
      const user = await client.fetchQuery({ queryKey: queryKeys.user.current, queryFn: getCurrentUser });
      if (!user.isResumeOnboardingComplete) throw new Error("Couldn’t confirm your resume. Try again.");
    },
    onSuccess: () => navigate("/onboarding/application"),
    onError: (error) => toast.error(error.message),
  });
  const hasResume = Boolean(resumes.data?.length);
  const busy = resumes.isPending || upload.isPending || manage.isPending || continueToProfile.isPending;

  return (
    <OnboardingFrame step="Resume" title="Add your resume"
      lead="Iris reads it to fill in applications and write cover letters. You can add versions for different kinds of roles later."
      actions={
        <>
          <span className="ts-xs text-grey-400">{hasResume ? "Your default resume is used unless you pick another." : "You need a resume to continue."}</span>
          <Btn type="button" variant="dark" size="md" disabled={!hasResume || busy}
            aria-busy={continueToProfile.isPending} onClick={() => continueToProfile.mutate()}>
            Continue<I.ArrowRight aria-hidden />
          </Btn>
        </>
      }>
      <ResumeDropzone uploading={upload.isPending} disabled={busy} onFile={(file) => upload.mutate(file)} />
      {resumes.isPending && <div className="mt-6"><OnboardingLoading label="Loading resumes" /></div>}
      {resumes.isError && (
        <div className="mt-6 flex items-center justify-between gap-3">
          <p role="alert" className="ts-sm text-red-600">Couldn’t load resumes.</p>
          <Btn variant="outline" onClick={() => void resumes.refetch()}>Retry</Btn>
        </div>
      )}
      {hasResume && (
        <div className="mt-6">
          <h2 className="ts-sm mb-2 text-grey-500">Uploaded</h2>
          <ul>{resumes.data?.map((resume) => <ResumeRow key={resume.id} resume={resume} busy={busy}
            onAction={(action) => manage.mutate({ action, resume })} />)}</ul>
        </div>
      )}
    </OnboardingFrame>
  );
}
