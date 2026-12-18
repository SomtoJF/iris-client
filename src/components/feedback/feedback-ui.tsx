import { Btn, Pill } from "@/components/redesign/ui";
import { cn } from "@/lib/utils";
import * as I from "@/components/redesign/icons";
import type { IssueType } from "@/services/issue";

export function IssueTypePill({ type }: { type: IssueType }) {
  return type === "bug" ? (
    <Pill tone="red" icon={<I.Bug />}>Bug</Pill>
  ) : (
    <Pill tone="purple" icon={<I.Bulb />}>Idea</Pill>
  );
}

export function ResolvedPill() {
  return <Pill tone="green" icon={<I.CheckCircle />}>Resolved</Pill>;
}

export function Vote({
  count,
  on,
  onToggle,
  disabled,
  label = "post",
}: {
  count: number;
  on: boolean;
  onToggle: () => void;
  disabled: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Remove your vote for this ${label}` : `Vote for this ${label}`}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "ts-xs flex h-11 w-10 shrink-0 flex-col items-center justify-center rounded-[10px] border tabular-nums transition-colors disabled:opacity-60 [&_svg]:size-4",
        on
          ? "border-purple-200 bg-purple-50 text-purple-600"
          : "border-grey-100 bg-white text-grey-600 hover:bg-grey-25",
      )}
    >
      <I.Up />{count}
    </button>
  );
}

export function PanelError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="ts-sm flex flex-col items-start gap-2 text-grey-600" role="alert">
      <p>{message}</p>
      <Btn variant="outline" onClick={onRetry}>Try again</Btn>
    </div>
  );
}
