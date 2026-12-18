import type { ReactNode } from "react";
import { Btn, EmptyState, Shimmer } from "@/components/redesign/ui";
import { Left, Right } from "@/components/redesign/icons";

export const APPLICATIONS_PAGE_SIZE = 10;

export function ResultsLoading() {
  return (
    <div className="grid gap-2" role="status" aria-label="Loading results">
      <Shimmer className="h-11" />
      {Array.from({ length: 5 }, (_, i) => <Shimmer key={i} className="h-[71px]" />)}
    </div>
  );
}

export function ResultsError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return <EmptyState art="pending" title={title} action={<Btn variant="outline" onClick={onRetry}>Try again</Btn>} />;
}

export function ResultsFooter({ page, size, shown, total, fetching, onPageChange }: {
  page: number;
  size: number;
  shown: number;
  total: number;
  fetching: boolean;
  onPageChange: (page: number) => void;
}) {
  if (!shown) return null;
  const start = page * size + 1;
  const end = start + shown - 1;
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="ts-sm tabular-nums text-grey-400">{start}–{end} of {total}</span>
      {total > size && <div className="flex items-center gap-2">
        <Btn variant="outline" size="sm" aria-label="Previous page" disabled={fetching || page === 0} onClick={() => onPageChange(page - 1)}><Left /></Btn>
        <Btn variant="outline" size="sm" aria-label="Next page" disabled={fetching || end >= total} onClick={() => onPageChange(page + 1)}><Right /></Btn>
      </div>}
    </div>
  );
}

export function ResultsToolbar({ tabs, children }: { tabs: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {tabs}
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">{children}</div>
    </div>
  );
}
