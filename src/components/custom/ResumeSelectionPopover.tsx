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
import { AutoSelectResumeOption, ResumeOption } from "./ResumeOption";

const optionRow = "flex min-w-0 cursor-pointer items-center justify-between gap-2 rounded-[10px] border px-3 py-2";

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
          <RadioGroup className="grid-cols-1" value={selectedResumeId} onValueChange={onResumeChange}>
            {autoSelectValue && (
              <label className={`${optionRow} border-purple-100 bg-purple-50 hover:bg-purple-100`}>
                <AutoSelectResumeOption />
                <RadioGroupItem value={autoSelectValue} />
              </label>
            )}
            {resumes.map((resume) => (
              <label
                key={resume.id}
                className={`${optionRow} border-grey-100 hover:bg-grey-25`}
              >
                <ResumeOption resume={resume} />
                <RadioGroupItem value={resume.id} />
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
