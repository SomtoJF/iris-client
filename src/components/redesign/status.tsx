import type { ReactNode } from "react";
import type { JobApplication, ResponseStatus } from "@/services/job";
import { Alert, CheckCircle, CircleDash, CircleDotDashed, CloseCircle, Loading, MinusCircle, PauseCircle } from "./icons";

type AppStatus = JobApplication["status"];

export type Tone = "grey" | "blue" | "sky" | "green" | "orange" | "red" | "purple" | "pink";

export const APP_STATUS: Record<AppStatus, { label: string; tone: Tone; icon: ReactNode }> = {
  pending: { label: "Pending", tone: "grey", icon: <CircleDash /> },
  started: { label: "Starting", tone: "blue", icon: <CircleDotDashed /> },
  queued: { label: "Queued", tone: "grey", icon: <CircleDash /> },
  processing: { label: "Applying", tone: "purple", icon: <Loading className="animate-spin [animation-duration:2.4s]" /> },
  applied: { label: "Applied", tone: "green", icon: <CheckCircle /> },
  blocked: { label: "Needs attention", tone: "orange", icon: <Alert /> },
  halted: { label: "Paused", tone: "orange", icon: <PauseCircle /> },
  failed: { label: "Failed", tone: "red", icon: <CloseCircle /> },
  cancelled: { label: "Cancelled", tone: "grey", icon: <MinusCircle /> },
};

export function getApplicationStatus(status: string | null | undefined): { label: string; tone: Tone; icon?: ReactNode } {
  if (status && Object.hasOwn(APP_STATUS, status)) return APP_STATUS[status as AppStatus];
  return { label: "Unknown status", tone: "grey" };
}

export const REPLY: Record<ResponseStatus, { label: string; color: string }> = {
  none: { label: "No reply yet", color: "var(--color-grey-400)" },
  interviewing: { label: "Interviewing", color: "var(--color-yellow-500)" },
  offer: { label: "Offer", color: "var(--color-blue-500)" },
  offer_accepted: { label: "Accepted", color: "var(--color-green-600)" },
  rejected: { label: "Rejected", color: "var(--color-red-500)" },
  ghosted: { label: "No response", color: "var(--color-grey-300)" },
};

export function getReplyStatus(reply: string | null | undefined): ResponseStatus {
  return reply && Object.hasOwn(REPLY, reply) ? reply as ResponseStatus : "none";
}
