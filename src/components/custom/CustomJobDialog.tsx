import { useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loading } from "@/components/redesign/icons";
import { Input, Select } from "@/components/redesign/form";
import { Btn } from "@/components/redesign/ui";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { queryKeys } from "@/querykeyfactory";
import { fetchResumes } from "@/services/resume";

/** Returns a user-facing message when the URL must not be used, or null if allowed. */
function blockedCustomJobUrlMessage(urlString: string): string | null {
  const trimmed = urlString.trim();
  if (!trimmed) return null;
  let host: string;
  try {
    host = new URL(trimmed).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
    return "LinkedIn job URLs are not supported. Try looking up the job on another site.";
  }
  if (host === "indeed.com" || host.endsWith(".indeed.com")) {
    return "Indeed job URLs are not supported. Try looking up the job on another site.";
  }
  if (
    host === "seek.com.au" ||
    host.endsWith(".seek.com.au") ||
    host === "seek.au" ||
    host.endsWith(".seek.au")
  ) {
    return "SEEK Australia job URLs are not supported. Try looking up the job on another site.";
  }
  if (
    host === "jobberman.com" ||
    host.endsWith(".jobberman.com") ||
    host === "jobberman.com.ng" ||
    host.endsWith(".jobberman.com.ng")
  ) {
    return "Jobberman job URLs are not supported. Try looking up the job on another site.";
  }
  if (host === "wellfound.com" || host.endsWith(".wellfound.com")) {
    return "Wellfound job URLs are not supported. Try looking up the job on another site.";
  }
  return null;
}

interface CustomJobDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: { jobUrl: string; resumeId?: string }) => Promise<boolean>;
  isLoading: boolean;
}

export default function CustomJobDialog({ open, onOpenChange, onSubmit, isLoading }: CustomJobDialogProps) {
  const [jobUrl, setJobUrl] = useState("");
  const [resumeId, setResumeId] = useState("");
  const [validationError, setValidationError] = useState("");
  const opener = useRef<HTMLElement | null>(null);
  const blockedMessage = blockedCustomJobUrlMessage(jobUrl);
  const error = blockedMessage || validationError;
  const { data: resumes = [] } = useQuery({
    queryKey: queryKeys.resume.all,
    queryFn: fetchResumes,
    enabled: open,
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (blockedMessage || isLoading) return;
    const url = jobUrl.trim();
    try {
      if (!["https:", "http:"].includes(new URL(url).protocol)) {
        setValidationError("Paste the full link to the job posting.");
        return;
      }
    } catch {
      setValidationError("Paste the full link to the job posting.");
      return;
    }
    if (await onSubmit({ jobUrl: url, resumeId: resumeId || undefined })) {
      setJobUrl("");
      setResumeId("");
    }
  }

  return (
    <Sheet open={open} onOpenChange={(next) => { if (!isLoading) onOpenChange(next); }}>
      <SheetContent
        className="iris-redesign gap-0 overflow-y-auto border-grey-100 bg-white data-[side=right]:w-full data-[side=right]:sm:max-w-[460px]"
        onOpenAutoFocus={() => { opener.current = document.activeElement as HTMLElement | null; }}
        onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus(); }}>
        <SheetHeader className="gap-2 px-5 pt-6">
          <SheetTitle className="ts-lg text-grey-900">Apply by link</SheetTitle>
          <SheetDescription className="ts-sm text-grey-500">Paste the job posting link to start your application.</SheetDescription>
        </SheetHeader>
        <form className="flex flex-col gap-5 p-5 pt-0" onSubmit={(event) => void handleSubmit(event)}>
          <FieldGroup>
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor="job-url">Job link</FieldLabel>
              <Input id="job-url" name="jobUrl" type="url" placeholder="https://" value={jobUrl}
                aria-invalid={!!error} aria-describedby={error ? "job-url-error" : undefined} disabled={isLoading} required
                onChange={(event) => { setJobUrl(event.target.value); setValidationError(""); }} />
              {error && <FieldError id="job-url-error">{error}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="job-resume">Resume</FieldLabel>
              <Select id="job-resume" value={resumeId} disabled={isLoading} onChange={(event) => setResumeId(event.target.value)}>
                <option value="">Default resume</option>
                {resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.displayName || resume.fileName}</option>)}
              </Select>
            </Field>
          </FieldGroup>
          <Btn type="submit" variant="dark" size="md" disabled={!jobUrl.trim() || isLoading || !!blockedMessage}>
            {isLoading && <Loading className="animate-spin" aria-hidden />}
            {isLoading ? "Starting…" : "Start application"}
          </Btn>
        </form>
      </SheetContent>
    </Sheet>
  );
}
