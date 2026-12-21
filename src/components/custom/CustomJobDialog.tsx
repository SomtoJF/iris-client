import { useRef, useState, type ComponentProps, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Select as SelectPrimitive } from "radix-ui";
import { CheckFill, Loading } from "@/components/redesign/icons";
import { Input } from "@/components/redesign/form";
import { Btn } from "@/components/redesign/ui";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectGroup, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { queryKeys } from "@/querykeyfactory";
import { fetchResumes } from "@/services/resume";
import { useFetchCurrentUser } from "@/hooks/user";
import { AutoSelectResumeOption, ResumeOption } from "./ResumeOption";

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

const DEFAULT_RESUME = "default";
const AUTO_SELECT_LABEL = "Automatically select a resume";

function ResumeSelectItem({ children, className, ...props }: ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item {...props} className={cn("relative flex min-w-0 cursor-default select-none flex-col rounded-[8px] px-2.5 py-2 pr-9 outline-none data-highlighted:bg-grey-50", className)}>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator className="absolute right-2.5 top-1/2 -translate-y-1/2 text-grey-600">
        <CheckFill aria-hidden className="size-4" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

export default function CustomJobDialog({ open, onOpenChange, onSubmit, isLoading }: CustomJobDialogProps) {
  const { user } = useFetchCurrentUser();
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
  const selectedResume = resumes.find((resume) => resume.id === resumeId);
  const selectedResumeName = selectedResume?.displayName || selectedResume?.fileName || "Default resume";
  const showAutoSelect = !resumeId && user?.resumeAutoSelect;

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
              <Select value={resumeId || DEFAULT_RESUME} disabled={isLoading}
                onValueChange={(value) => setResumeId(value === DEFAULT_RESUME ? "" : value)}>
                <SelectTrigger id="job-resume" size="form"
                  className={cn("w-full min-w-0 gap-2 [&>[data-slot=select-value]]:min-w-0", showAutoSelect && "h-auto min-h-[52px] bg-purple-50/50")}>
                  <SelectValue>
                    {showAutoSelect ? <AutoSelectResumeOption /> : <span className="min-w-0 truncate" title={selectedResumeName}>{selectedResumeName}</span>}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent position="popper" align="start"
                  className="iris-redesign w-(--radix-select-trigger-width) max-w-(--radix-select-content-available-width) rounded-[12px] border border-grey-100 bg-white">
                  <SelectGroup className="grid gap-1">
                    <ResumeSelectItem value={DEFAULT_RESUME} textValue={user?.resumeAutoSelect ? AUTO_SELECT_LABEL : "Default resume"}
                      className={user?.resumeAutoSelect ? "bg-purple-50 data-highlighted:bg-purple-100" : "ts-sm"}>
                      {user?.resumeAutoSelect ? <AutoSelectResumeOption /> : "Default resume"}
                    </ResumeSelectItem>
                    {resumes.map((resume) => (
                      <ResumeSelectItem key={resume.id} value={resume.id} textValue={resume.displayName || resume.fileName}>
                        <ResumeOption resume={resume} />
                      </ResumeSelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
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
