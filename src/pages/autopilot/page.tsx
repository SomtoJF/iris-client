import { useState } from "react";
import { AlarmClockCheckRegular, PauseRegular, PlayRegular } from "@mingcute/react/core-regular";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Tabs as RadixTabs } from "radix-ui";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { useApplyByLink } from "@/components/custom/use-apply-by-link";
import { Row, SaveBar, Section, TagInput } from "@/components/redesign/form";
import { Btn, BtnLink, IrisMark, Page, Tabs } from "@/components/redesign/ui";
import { Bulb } from "@/components/redesign/icons";
import { usePageTitle } from "@/hooks/page-title";
import { queryKeys } from "@/querykeyfactory";
import { autopilotKey, saveAutopilot, setAutopilotPaused, useAutopilot,
  type AutopilotConfiguration, type AutopilotState, type Recurrence, type Rules } from "@/services/autopilot";
import { fetchResumes } from "@/services/resume";
import { useUserStore } from "@/zustand/userstore";
import DecisionRules from "./decision";
import Preferences from "./preferences";
import IrisAvatar from "./iris-avatar";

type Tab = "preferences" | "exceptions" | "decision";
type UpdateTargets = (patch: Partial<Rules["targets"]>) => void;

function validSearchTime(time: string) {
  return /^[0-2]\d:[0-5]\d$/.test(time) && Number(time.slice(0, 2)) < 24;
}

function ExclusionRules({ targets, update }: { targets: Rules["targets"]; update: UpdateTargets }) {
  return (
    <Section title="Exclude from search" lead="Your current employer, places you've already been through, anything you'd rather not see." className="max-w-[960px]">
      <Row label="Companies" htmlFor="pilot-excluded-companies">
        <TagInput id="pilot-excluded-companies" label="Excluded companies" value={targets.excludeCompanies}
          onChange={(excludeCompanies) => update({ excludeCompanies })} placeholder="Company name" />
      </Row>
      <Row label="Words in the posting" htmlFor="pilot-excluded-keywords">
        <TagInput id="pilot-excluded-keywords" label="Excluded keywords" value={targets.excludeKeywords}
          onChange={(excludeKeywords) => update({ excludeKeywords })} placeholder="unpaid, commission only…" />
      </Row>
      <p className="ts-sm flex items-start gap-2 rounded-[10px] bg-sky-50 px-3 py-2.5 text-sky-700">
        <Bulb aria-hidden className="mt-0.5 size-4 shrink-0 text-sky-500" />
        Iris skips jobs that match these exclusions and jobs you’ve already applied to.
      </p>
    </Section>
  );
}

function RunSummary({ state }: { state: AutopilotState }) {
  const run = state.latestRun;
  if (!run) return null;
  if (run.status === "processing") return <p>Iris is searching for matches.</p>;
  if (run.status === "failed") return <p>The latest search failed.</p>;
  const count = run.matches.length;
  return (
    <p className="flex flex-wrap items-center gap-x-3">
      <span>{count ? `Last search found ${count} ${count === 1 ? "match" : "matches"}.` : "Last search found no new matches."}</span>
      {count > 0 && <BtnLink to="/matches" variant="ghost" size="sm">View matches</BtnLink>}
    </p>
  );
}

function Status({ state, busy, onToggle }: { state: AutopilotState; busy: boolean; onToggle: () => void }) {
  const { schedule, recurrence, rules } = state;
  const enabled = !schedule.paused;
  const canStart = rules.targets.titles.length > 0;
  const status = schedule.pending ? "Updating your schedule…" : enabled ? "Autopilot is on."
    : schedule.configured ? "Autopilot is paused." : "Autopilot is off.";
  const next = schedule.nextSearch && new Intl.DateTimeFormat(undefined, {
    weekday: "short", hour: "numeric", minute: "numeric", timeZone: recurrence.timeZone,
  }).format(new Date(schedule.nextSearch));
  return (
    <div className="flex flex-wrap items-center gap-8 max-sm:gap-x-6 max-sm:gap-y-5">
      <IrisAvatar enabled={enabled} />
      <div role="status" className="ts-lg min-w-0 flex-1 text-grey-500 max-sm:order-last max-sm:basis-full max-sm:text-[17px] max-sm:leading-6">
        <p className="flex flex-wrap gap-x-2">
          <span className="flex items-center gap-1 font-semibold text-grey-900"><IrisMark className="size-6" />{status}</span>
          {!schedule.pending && enabled && next && (
            <span className="inline-flex flex-wrap items-center gap-1">
              <AlarmClockCheckRegular aria-hidden className="size-5" /> Next search around {next}
            </span>
          )}
          {!canStart && <span>Save a job title in Preferences to get started.</span>}
        </p>
        <RunSummary state={state} />
      </div>
      <Btn variant={enabled ? "outline" : "dark"} disabled={busy || (!enabled && !canStart)} onClick={onToggle}
        className="max-sm:ml-auto [&_svg]:text-current">
        {enabled ? <><PauseRegular aria-hidden />Pause</> : <><PlayRegular aria-hidden />{schedule.configured ? "Resume" : "Turn on"}</>}
      </Btn>
    </div>
  );
}

function Autopilot({ userId }: { userId: string }) {
  const query = useAutopilot(userId);
  const queryClient = useQueryClient();
  const state = query.data;
  const { data: resumes = [], isError: resumesUnavailable } = useQuery({ queryKey: queryKeys.resume.all, queryFn: fetchResumes });
  const [edits, setEdits] = useState<AutopilotConfiguration | null>(null);
  const [params, setParams] = useSearchParams();
  const { applyButton, applyDialog } = useApplyByLink();
  const key = autopilotKey(userId);
  const cancelRead = () => queryClient.cancelQueries({ queryKey: key });
  const showError = (error: Error) => toast.error(error.message);
  const save = useMutation({
    mutationFn: saveAutopilot,
    onMutate: cancelRead,
    onSuccess: (saved, submitted) => {
      queryClient.setQueryData(key, saved);
      setEdits((current) => current === submitted ? null : current);
      toast.success("Autopilot settings saved.");
    },
    onError: showError,
  });
  const toggle = useMutation({
    mutationFn: setAutopilotPaused,
    onMutate: cancelRead,
    onSuccess: (updated) => queryClient.setQueryData(key, updated),
    onError: showError,
  });

  if (!state) return (
    <Page title="Autopilot" action={applyButton} className="mx-auto w-full max-w-[1340px]">
      {query.isPending ? <p role="status" className="ts-sm text-grey-500">Loading Autopilot…</p> : (
        <div role="alert" className="flex items-center gap-3">
          <p className="ts-sm text-grey-600">Autopilot is unavailable.</p>
          <Btn onClick={() => void query.refetch()}>Retry</Btn>
        </div>
      )}
      {applyDialog}
    </Page>
  );

  const saved = { rules: state.rules, recurrence: state.recurrence };
  const draft = edits ?? saved;
  const requestedTab = params.get("tab");
  const tab = requestedTab === "preferences" || requestedTab === "exceptions" || requestedTab === "decision"
    ? requestedTab
    : state.rules.targets.titles.length ? "decision" : "preferences";
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const busy = save.isPending || toggle.isPending;

  function changeTab(next: Tab) {
    setParams((current) => {
      const updated = new URLSearchParams(current);
      updated.set("tab", next);
      return updated;
    }, { replace: true, preventScrollReset: true });
  }

  function update(patch: Partial<Rules>) {
    setEdits((current) => {
      const config = current ?? saved;
      return { ...config, rules: { ...config.rules, ...patch } };
    });
  }

  function updateTargets(patch: Partial<Rules["targets"]>) {
    setEdits((current) => {
      const config = current ?? saved;
      return { ...config, rules: { ...config.rules, targets: { ...config.rules.targets, ...patch } } };
    });
  }

  function updateRecurrence(patch: Partial<Recurrence>) {
    setEdits((current) => {
      const config = current ?? saved;
      return { ...config, recurrence: { ...config.recurrence, ...patch } };
    });
  }

  function saveRules() {
    if (busy || !dirty) return;
    if (!draft.recurrence.weekdays.length || !validSearchTime(draft.recurrence.localTime)) {
      changeTab("decision");
      toast.error("Choose at least one search day and a valid time.");
      return;
    }
    save.mutate(draft);
  }

  return (
    <Page title="Autopilot" action={applyButton} className="mx-auto w-full max-w-[1340px] pb-28">
      <Status state={state} busy={busy} onToggle={() => toggle.mutate(!state.schedule.paused)} />
      <hr className="border-grey-50" />
      <Tabs<Tab> label="Autopilot settings" value={tab} onChange={changeTab}
        listClassName="max-sm:flex-wrap max-sm:overflow-visible max-sm:[&>button]:px-2" tabs={[
        { value: "preferences", label: "Preferences", count: draft.rules.targets.titles.length },
        { value: "exceptions", label: "Exceptions", count: draft.rules.targets.excludeCompanies.length + draft.rules.targets.excludeKeywords.length },
        { value: "decision", label: "Decision & Limits" },
      ]}>
        <RadixTabs.Content value="preferences" className="mt-8">
          {resumesUnavailable && <p role="status" className="ts-sm mb-3 text-grey-500">Resume options are unavailable.</p>}
          <Preferences rules={draft.rules} resumes={resumes} update={update} updateTargets={updateTargets} />
        </RadixTabs.Content>
        <RadixTabs.Content value="exceptions" className="mt-8">
          <ExclusionRules targets={draft.rules.targets} update={updateTargets} />
        </RadixTabs.Content>
        <RadixTabs.Content value="decision" className="mt-8">
          <DecisionRules rules={draft.rules} recurrence={draft.recurrence} update={update} updateRecurrence={updateRecurrence} />
        </RadixTabs.Content>
      </Tabs>
      <SaveBar show={dirty} disabled={busy} onDiscard={() => setEdits(null)} onSave={saveRules} />
      {applyDialog}
    </Page>
  );
}

export default function AutopilotPage() {
  usePageTitle("Autopilot");
  const userId = useUserStore((state) => state.user?.id);
  return userId ? <Autopilot key={userId} userId={userId} /> : null;
}
