// The email Iris sends when an Autopilot session finishes: when to send it, and what it will say, filled in from
// your own applications so the preview is the real thing. Needs a mail sender on the API; nothing is sent from here.
import { Fragment } from "react";
import { api, type Autopilot, type JobApplication } from "@/lib/api";
import { useMe } from "@/lib/session";
import { useQuery } from "@tanstack/react-query";
import { useAllJobs } from "./Overview";
import { needsYou } from "@/lib/status";
import { IrisMark, Logo } from "./ui";
import { Row, Section, Segment } from "./form";

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const DAY = 864e5;

function Group({ title, jobs, more }: { title: string; jobs: JobApplication[]; more: number }) {
  if (!jobs.length) return null;
  return (
    <div className="flex flex-col gap-3">
      <h4 className="ts-sm-bold text-grey-900">{title}</h4>
      {jobs.map((j) => (
        <div key={j.id} className="flex items-center gap-3">
          <Logo name={j.companyName} url={j.url} size={24} />
          <span className="ts-sm min-w-0 flex-1 truncate text-grey-900">{j.jobTitle} <span className="text-grey-400">{j.companyName}</span></span>
        </div>
      ))}
      {more > 0 && <span className="ts-sm text-grey-400">and {more} more</span>}
    </div>
  );
}

export function AutopilotEmails({ draft, setDraft }: { draft: Autopilot; setDraft: (p: Autopilot) => void }) {
  const { data: me } = useMe();
  const jobs = useAllJobs().data?.data ?? [];
  const matches = useQuery({ queryKey: ["matches"], queryFn: api.matches });
  const when = draft.emailWhen ?? "always";
  const waiting = jobs.filter((j) => needsYou(j.status));
  const sent = jobs.filter((j) => j.appliedAt && Date.now() - +new Date(j.appliedAt) < 3 * DAY);
  const fresh = (matches.data ?? []).filter((m) => m.status === "new").length;
  const parts = [sent.length && `${count(sent.length, "application")} sent`, waiting.length && `${count(waiting.length, "needs", "need")} you`, !sent.length && !waiting.length && fresh && `${count(fresh, "new match", "new matches")}`].filter(Boolean) as string[];
  const subject = parts.join(", ") || "Nothing new this time";
  const quiet = when === "needed" && !waiting.length;

  return (
    <Section title="Email when a session finishes" lead="A short summary, so you don't have to keep checking." className="max-w-[960px]">
      <Row label="Send it">
        <Segment label="Send it" value={when} onChange={(emailWhen) => setDraft({ ...draft, emailWhen })}
          options={[{ value: "always", label: "After every session" }, { value: "needed", label: "Only when I'm needed" }, { value: "off", label: "Never" }]} />
      </Row>
      {when !== "off" && <>
        <Row label="Sent to"><p className="ts-sm flex min-h-[38px] items-center text-grey-900">{me?.email}</p></Row>
        <Row label="Preview">
          {quiet ? <p className="ts-sm flex min-h-[38px] items-center text-grey-500">Nothing needs you right now, so no email would go out.</p> : (
            <article aria-label="Email preview" className="flex max-w-[520px] flex-col gap-2 rounded-[24px] bg-grey-25 p-2">
              <header className="flex items-center gap-3 px-3 pb-1 pt-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-white"><IrisMark className="size-5" /></span>
                <div className="min-w-0"><p className="ts-sm text-grey-400">Iris</p><h3 className="ts-sm-bold truncate text-grey-900">{subject}</h3></div>
              </header>
              <div className="flex flex-col gap-6 rounded-[16px] bg-white p-5">
                <p className="ts-sm text-grey-600">Hi {me?.firstName}, Autopilot just finished.{fresh > 0 && <> There {fresh === 1 ? "is" : "are"} {count(fresh, "new match", "new matches")} to look at.</>}</p>
                {[["Needs you", waiting], ["Sent", sent]].map(([t, js]) => <Fragment key={t as string}><Group title={t as string} jobs={(js as JobApplication[]).slice(0, 3)} more={(js as JobApplication[]).length - 3} /></Fragment>)}
                <span aria-hidden className="ts-sm inline-flex h-[38px] items-center self-start rounded-[10px] bg-grey-900 px-3 text-white">{waiting.length ? "Answer and finish" : fresh ? "See matches" : "Open Iris"}</span>
              </div>
            </article>
          )}
        </Row>
      </>}
    </Section>
  );
}
