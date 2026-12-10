import { CircleAlert, CircleCheck, CircleDashed, CircleDot, CircleMinus, CirclePause, CircleX, LoaderCircle } from "@/ui/icons";
import type { ReactNode } from "react";
import type { AppStatus, ResponseStatus } from "./api";

type Meta = { label: string; color: string; icon: ReactNode; hint: string };

/** How each application status reads to a job seeker. Iris's internal words stay internal. */
export const STATUS: Record<AppStatus, Meta> = {
  started: { label: "Starting", color: "#3a6df0", icon: <CircleDot />, hint: "Iris is opening the posting." },
  queued: { label: "Queued", color: "#a1a1aa", icon: <CircleDashed />, hint: "Waiting for a free browser." },
  processing: { label: "Applying", color: "#d9a319", icon: <LoaderCircle className="animate-spin [animation-duration:2.4s]" />, hint: "Iris is filling in the form right now." },
  applied: { label: "Applied", color: "#6d5ce7", icon: <CircleCheck />, hint: "Submitted." },
  blocked: { label: "Needs you", color: "#d27a16", icon: <CircleAlert />, hint: "The form asked something Iris can't answer from your profile." },
  halted: { label: "Paused", color: "#d27a16", icon: <CirclePause />, hint: "Iris stopped and is waiting on you." },
  failed: { label: "Failed", color: "#d8453c", icon: <CircleX />, hint: "Something went wrong. You can try again." },
  cancelled: { label: "Cancelled", color: "#a1a1aa", icon: <CircleMinus />, hint: "You stopped this one." },
};

export const RESPONSE: Record<ResponseStatus, { label: string; color: string }> = {
  none: { label: "No reply yet", color: "#d4d4d8" },
  interviewing: { label: "Interviewing", color: "#3a6df0" },
  offer: { label: "Offer", color: "#2a9450" },
  offer_accepted: { label: "Accepted", color: "#1d7a40" },
  rejected: { label: "Rejected", color: "#d8453c" },
  ghosted: { label: "No response", color: "#a1a1aa" },
};

export const needsYou = (s: AppStatus) => s === "blocked" || s === "halted";
export const inFlight = (s: AppStatus) => s === "started" || s === "queued" || s === "processing";

export function StatusLabel({ status }: { status: AppStatus }) {
  const m = STATUS[status];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] [&_svg]:size-4" style={{ color: m.color }} title={m.hint}>
      {m.icon}<span className="text-ink/75">{m.label}</span>
    </span>
  );
}

/** Tinted, upper-case status, like the Figma "IN PROGRESS" pill. For headers and detail panels. */
export const STATUS_TONE: Record<AppStatus, "blue" | "green" | "orange" | "red" | "violet" | "grey"> = {
  started: "blue", queued: "grey", processing: "orange", applied: "violet", blocked: "orange", halted: "orange", failed: "red", cancelled: "grey",
};
export const RESPONSE_TONE: Record<ResponseStatus, "blue" | "green" | "orange" | "red" | "violet" | "grey"> = {
  none: "grey", interviewing: "blue", offer: "green", offer_accepted: "green", rejected: "red", ghosted: "grey",
};
