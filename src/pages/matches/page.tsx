import { useState } from "react";
import { useSearchParams } from "react-router";
import {
  AutopilotStrip, Btn, BtnLink, Chip, Detail, EmptyState, JobTitle, LinkPill, Logo,
  Page, PanelHead, PanelSection, ResponsivePanel, Rule, SearchBox,
} from "@/components/redesign/ui";
import * as I from "@/components/redesign/icons";
import { usePageTitle } from "@/hooks/page-title";
import { type AutopilotMatch, useAutopilot } from "@/services/autopilot";
import { useUserStore } from "@/zustand/userstore";

function MatchPanel({ match, autoSelect, onClose }: { match: AutopilotMatch; autoSelect: boolean; onClose: () => void }) {
  return (
    <div className="flex flex-col gap-5 px-5 py-6">
      <PanelHead logo={<Logo name={match.companyName} />} title={match.title} company={match.companyName} onClose={onClose}>
        <Chip icon={<I.Confidence />}>{match.fitScore}% fit</Chip>
      </PanelHead>
      <Rule />
      <PanelSection title="Details">
        <div className="grid gap-2">
          {match.datePosted && <Detail icon={<I.History />} label="Posted">{match.datePosted}</Detail>}
          <Detail icon={<I.CircleDotDashed />} label="Posting"><LinkPill href={match.url} /></Detail>
          {autoSelect && <Detail icon={<I.Document2 />} label="Resume">Auto-selected when you apply through Iris</Detail>}
        </div>
      </PanelSection>
      <Rule />
      <PanelSection title="Why Iris picked it">
        <ul className="ts-sm grid list-disc gap-2 pl-5 text-grey-600">
          {match.reasons.map((reason, index) => <li key={index}>{reason}</li>)}
        </ul>
      </PanelSection>
    </div>
  );
}

function Matches({ userId }: { userId: string }) {
  const autopilot = useAutopilot(userId);
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const run = autopilot.data?.latestRun;
  const autoSelect = autopilot.data?.rules.resumeAutoSelect ?? false;
  const matches = run?.matches ?? [];
  const needle = search.trim().toLowerCase();
  const visible = matches.filter(({ title, companyName }) => `${title} ${companyName}`.toLowerCase().includes(needle));
  const selected = matches.find(({ id }) => id === params.get("id"));

  function setOpen(id?: string) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (id) next.set("id", id);
      else next.delete("id");
      return next;
    }, { replace: true });
  }

  const message = autopilot.data?.schedule.paused ? "Autopilot is paused."
    : run?.status === "processing" ? "Iris is searching for matches."
    : run?.status === "failed" ? "The latest search failed."
    : run?.status === "completed" ? "Results from your latest search." : "Waiting for the first scheduled search.";

  return (
    <div className="flex min-h-full">
      <Page title="Matches" className="min-w-0 flex-1 gap-6">
        {autopilot.isPending ? <p role="status" className="ts-sm text-grey-500">Loading matches…</p>
          : !autopilot.data ? (
            <EmptyState art="pending" title="Matches are unavailable" body="Try loading your matches again."
              action={<Btn onClick={() => void autopilot.refetch()}>Retry</Btn>} />
          ) : <>
            <AutopilotStrip icon={<I.Autopilot />} action={<BtnLink to="/autopilot" variant="raised"><I.Settings4 />Edit rules</BtnLink>}>
              {message}
            </AutopilotStrip>
            {matches.length > 0 && <SearchBox value={search} onChange={setSearch} placeholder="Search matches…" />}
            {visible.length ? (
              <ul className="divide-y divide-grey-50 rounded-xl border border-grey-100">
                {visible.map((match) => (
                  <li key={match.id}>
                    <button type="button" onClick={() => setOpen(match.id)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-grey-25 focus-visible:outline-2 focus-visible:outline-purple-400">
                      <Logo name={match.companyName} />
                      <div className="min-w-0 flex-1">
                        <JobTitle title={match.title} company={match.companyName} />
                        {autoSelect && <span className="ts-xs mt-1 inline-block rounded-md bg-purple-50 px-1.5 py-0.5 text-purple-700">Resume auto-selected on apply</span>}
                      </div>
                      <span className="ts-sm shrink-0 tabular-nums text-grey-600">{match.fitScore}% fit</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState art="favorite" title={needle ? "No matches for that search" : "No matches yet"}
                body={needle ? "Try a different role or company." : run?.status === "completed"
                  ? "Iris found no new jobs that fit your preferences." : "New roles appear here after a scheduled search."}
                action={needle ? <Btn onClick={() => setSearch("")}>Clear search</Btn> : undefined} />
            )}
          </>}
      </Page>
      <ResponsivePanel open={Boolean(selected)} label="Match details" onClose={() => setOpen()}>
        {selected && <MatchPanel match={selected} autoSelect={autoSelect} onClose={() => setOpen()} />}
      </ResponsivePanel>
    </div>
  );
}

export default function MatchesPage() {
  usePageTitle("Matches");
  const userId = useUserStore((state) => state.user?.id);
  return userId ? <Matches key={userId} userId={userId} /> : null;
}
