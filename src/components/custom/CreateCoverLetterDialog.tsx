import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Btn } from "@/components/redesign/ui";
import { Field, FieldDescription, FieldGroup } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Input, Textarea } from "@/components/redesign/form";
import { ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  createCoverLetter,
  type CreateCoverLetterResponse,
} from "@/services/coverletter";
import { fetchResumes } from "@/services/resume";
import { toast } from "@/hooks/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/querykeyfactory";
import { useFetchCurrentUser } from "@/hooks/user";
import { cn } from "@/lib/utils";
import { AutoSelectResumeOption, ResumeOption } from "./ResumeOption";

interface CreateCoverLetterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (result: CreateCoverLetterResponse) => void;
}

function RequiredMark() {
  return <span className="text-red-500">*</span>;
}

const AUTO_SELECT_RESUME = "auto";
const resumeRow = "flex min-w-0 cursor-pointer items-center gap-3 rounded-[10px] border px-3 py-2 has-[[data-state=checked]]:border-purple-300";

export default function CreateCoverLetterDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateCoverLetterDialogProps) {
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [url, setUrl] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [pickedResumeId, setPickedResumeId] = useState<string | null>(null);
  const [resumesOpen, setResumesOpen] = useState(false);
  const queryClient = useQueryClient();
  const { user } = useFetchCurrentUser();

  const { data: resumes = [] } = useQuery({
    queryKey: queryKeys.resume.all,
    queryFn: fetchResumes,
    enabled: open,
  });

  const defaultResumeId = resumes.find((resume) => resume.isActive)?.id ?? resumes[0]?.id;
  const selectedResumeId = pickedResumeId ?? (user?.resumeAutoSelect && defaultResumeId ? AUTO_SELECT_RESUME : defaultResumeId);
  const autoSelect = selectedResumeId === AUTO_SELECT_RESUME;
  const selectedResume = resumes.find((resume) => resume.id === selectedResumeId);

  const createMutation = useMutation({
    mutationFn: createCoverLetter,
    onSuccess: (result) => {
      toast.success("Cover letter generation started");
      queryClient.invalidateQueries({
        queryKey: queryKeys.coverLetter.lists(),
      });
      resetForm();
      onOpenChange(false);
      onCreated(result);
    },
    onError: (err: unknown) => {
      toast.error(
        err instanceof Error ? err.message : "Failed to create cover letter",
      );
      queryClient.invalidateQueries({
        queryKey: queryKeys.coverLetter.lists(),
      });
    },
  });
  const isCreating = createMutation.isPending;

  const canSubmit =
    companyName.trim() &&
    jobTitle.trim() &&
    url.trim() &&
    jobDescription.trim() &&
    (autoSelect ? resumes.length > 0 : !!selectedResume);

  function resetForm() {
    setCompanyName("");
    setJobTitle("");
    setUrl("");
    setJobDescription("");
    setPickedResumeId(null);
    setResumesOpen(false);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isCreating) return;
    onOpenChange(nextOpen);
  }

  function handleSubmit() {
    if (!canSubmit || isCreating) return;
    createMutation.mutate({
      companyName: companyName.trim(),
      jobTitle: jobTitle.trim(),
      url: url.trim(),
      jobDescription: jobDescription.trim(),
      ...(autoSelect ? { resumeAutoSelect: true } : { resumeId: selectedResume?.id }),
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="iris-redesign max-h-[85vh] overflow-y-auto rounded-[16px] border-grey-100 bg-white sm:max-w-xl"
        onInteractOutside={(e) => {
          if (isCreating) e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (isCreating) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle className="ts-lg text-[20px] leading-7 font-medium text-grey-900">New cover letter</DialogTitle>
          <DialogDescription className="ts-sm text-grey-500">
            Tell us about the role and pick the resume to use.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <Label htmlFor="cl-company" className="ts-sm-bold leading-5 font-semibold text-grey-900">
              Company Name <RequiredMark />
            </Label>
            <Input
              id="cl-company"
              placeholder="Acme Inc."
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              disabled={isCreating}
              required
            />
          </Field>
          <Field>
            <Label htmlFor="cl-title" className="ts-sm-bold leading-5 font-semibold text-grey-900">
              Job Title <RequiredMark />
            </Label>
            <Input
              id="cl-title"
              placeholder="Senior Software Engineer"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              disabled={isCreating}
              required
            />
          </Field>
          <Field>
            <Label htmlFor="cl-url" className="ts-sm-bold leading-5 font-semibold text-grey-900">
              Job URL <RequiredMark />
            </Label>
            <Input
              id="cl-url"
              type="url"
              placeholder="https://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={isCreating}
              required
            />
          </Field>
          <Field>
            <Label htmlFor="cl-description" className="ts-sm-bold leading-5 font-semibold text-grey-900">
              Job Description <RequiredMark />
            </Label>
            <Textarea
              id="cl-description"
              placeholder="Paste the job description here..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              disabled={isCreating}
              className="min-h-40 max-h-52"
              required
            />
            {isCreating && (
              <FieldDescription className="ts-xs text-orange-600">
                Starting generation — this runs in the background and can take a
                minute or two. You'll be notified when it's ready.
              </FieldDescription>
            )}
          </Field>
          <Field>
            <button
              type="button"
              className="flex min-w-0 items-center gap-1 ts-sm-bold text-grey-900 hover:text-grey-700 cursor-pointer disabled:opacity-50 [&_svg]:shrink-0"
              onClick={() => setResumesOpen((v) => !v)}
              disabled={isCreating}
              aria-expanded={resumesOpen}
            >
              {resumesOpen ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
              Resume <RequiredMark />
              {(autoSelect || selectedResume) && (
                <span className="ts-sm text-grey-500 ml-1 min-w-0 truncate">
                  — {autoSelect ? "Automatically select a resume" : selectedResume?.displayName || selectedResume?.fileName}
                </span>
              )}
            </button>

            {resumesOpen && (
              <div className="max-h-60 overflow-y-auto p-3">
                {resumes.length === 0 ? (
                  <p className="ts-sm text-grey-500 text-center py-4">
                    No resumes uploaded yet
                  </p>
                ) : (
                  <RadioGroup
                    value={selectedResumeId}
                    onValueChange={setPickedResumeId}
                    disabled={isCreating}
                    className="grid-cols-1 gap-2"
                    aria-label="Resume"
                  >
                    <label className={cn(resumeRow, "justify-between border-purple-100 bg-purple-50 hover:bg-purple-100")}>
                      <AutoSelectResumeOption />
                      <RadioGroupItem value={AUTO_SELECT_RESUME} />
                    </label>
                    {resumes.map((resume) => (
                      <label key={resume.id} className={cn(resumeRow, "border-grey-100 bg-grey-25 hover:bg-grey-50")}>
                        <ResumeOption resume={resume} />
                        <RadioGroupItem value={resume.id} />
                      </label>
                    ))}
                  </RadioGroup>
                )}
              </div>
            )}
          </Field>
        </FieldGroup>

        <DialogFooter>
          <DialogClose asChild>
            <Btn type="button" variant="outline" disabled={isCreating}>
              Cancel
            </Btn>
          </DialogClose>
          <Btn
            type="submit"
            variant="dark"
            disabled={!canSubmit || isCreating}
            onClick={handleSubmit}
          >
            {isCreating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-1" />
                Generating...
              </>
            ) : (
              "Generate"
            )}
          </Btn>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
