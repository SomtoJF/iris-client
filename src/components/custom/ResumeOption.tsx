import dayjs from "@/lib/dayjs";
import { Document2 } from "@/components/redesign/icons";
import { formatFileSize } from "@/components/redesign/format";
import type { Resume } from "@/services/resume";

export function AutoSelectResumeOption() {
  return (
    <span className="flex min-w-0 items-center gap-2.5 whitespace-normal">
      <span aria-hidden className="size-[22.4px] shrink-0 rounded-full bg-[color-mix(in_srgb,var(--color-purple-400)_90%,white)]" />
      <span className="flex min-w-0 flex-col">
        <span className="ts-sm font-semibold text-grey-900">Automatically select a resume</span>
        <span className="ts-xs text-grey-500">Iris picks the best match for each job posting.</span>
      </span>
    </span>
  );
}

export function ResumeOption({ resume }: { resume: Resume }) {
  const name = resume.displayName || resume.fileName;
  const added = resume.createdAt && dayjs(resume.createdAt).fromNow();

  return (
    <span className="flex min-w-0 flex-1 items-center gap-2.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-grey-50 text-grey-500">
        <Document2 aria-hidden className="size-4" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="ts-sm flex min-w-0 items-center gap-x-2 text-grey-900">
          <span className="min-w-0 truncate" title={name}>{name}</span>
          {resume.isActive && <span className="ts-2xs shrink-0 rounded bg-grey-50 px-1.5 text-grey-600">Active</span>}
        </span>
        {name !== resume.fileName && <span className="ts-xs truncate text-grey-500" title={resume.fileName}>{resume.fileName}</span>}
        <span className="ts-xs flex flex-wrap gap-x-1 text-grey-500">
          {formatFileSize(resume.fileSize)}
          {added && <><span aria-hidden>·</span><span>Added {added}</span></>}
        </span>
      </span>
    </span>
  );
}
