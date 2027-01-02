import type { JobApplication, ResponseStatus } from "@/services/job";

// The API accepts these four states for filtering and writes. Older rows may
// still have an offer status, which is displayed without a drop target.
export const WRITABLE_REPLIES = ["none", "interviewing", "rejected", "ghosted"] as const satisfies ResponseStatus[];
export type WritableReply = typeof WRITABLE_REPLIES[number];
export type JobStatus = JobApplication["status"];

export function canChangeReply(status: JobStatus): boolean {
  return status === "applied";
}

export function isActionable(status: JobStatus): boolean {
  return status === "failed" || status === "cancelled" || status === "halted";
}
