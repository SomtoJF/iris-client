import { ChevronDown, Loader2 } from "lucide-react";
import type { ReactElement } from "react";
import { Btn } from "@/components/redesign/ui";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { Resume } from "@/services/resume";

export function ResumeSelectionPopover({
  selectedCount,
  resumes,
  selectedResumeId,
  autoSelectValue,
  onResumeChange,
  isLoading,
  open,
  onOpenChange,
  onConfirm,
  triggerLabel,
  description,
  emptyMessage,
  confirmLabel,
  trigger,
}: {
  selectedCount: number;
  resumes: Resume[];
  selectedResumeId: string;
  autoSelectValue?: string;
  onResumeChange: (id: string) => void;
  isLoading: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  triggerLabel: string;
  description: string;
  emptyMessage: string;
  confirmLabel: string;
  trigger?: ReactElement;
}) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        {trigger ?? <Btn variant="dark">
          {triggerLabel} ({selectedCount})
          <ChevronDown className="ml-2 h-4 w-4" />
        </Btn>}
      </PopoverTrigger>
      <PopoverContent align="start" side="bottom" className="iris-redesign w-80 gap-3 rounded-[16px] border-grey-100 bg-white p-3 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.14)] ring-0">
        <div>
          <p className="ts-sm-bold text-grey-900">Choose a resume</p>
          <p className="ts-xs text-grey-500">{description}</p>
        </div>
        {resumes.length === 0 ? (
          <p className="ts-sm py-3 text-grey-500">{emptyMessage}</p>
        ) : (
          <RadioGroup value={selectedResumeId} onValueChange={onResumeChange}>
            {autoSelectValue && (
              <label className="ts-sm flex cursor-pointer items-center gap-2 rounded-[10px] border border-grey-100 px-3 py-2 text-grey-900 hover:bg-grey-25">
                <RadioGroupItem value={autoSelectValue} />
                Automatically select a resume for each job
              </label>
            )}
            {resumes.map((resume) => (
              <label
                key={resume.id}
                className="ts-sm flex cursor-pointer items-center gap-2 rounded-[10px] border border-grey-100 px-3 py-2 text-grey-900 hover:bg-grey-25"
              >
                <RadioGroupItem value={resume.id} />
                <span className="min-w-0 flex-1 truncate">
                  {resume.displayName || resume.fileName}
                </span>
                {resume.isActive ? (
                  <span className="ts-xs text-grey-500">Active</span>
                ) : null}
              </label>
            ))}
          </RadioGroup>
        )}
        <Btn
          type="button"
          variant="dark"
          size="md"
          className="w-full"
          disabled={!selectedResumeId || resumes.length === 0 || isLoading}
          onClick={onConfirm}
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : confirmLabel}
        </Btn>
      </PopoverContent>
    </Popover>
  );
}
