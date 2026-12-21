import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Input, NativeSelect, Range, Row, SaveBar, Section, Switch, TagInput, Toggles } from "@/components/redesign/form";
import { AutopilotStrip, Btn, BtnLink, Page, Pill, Tabs } from "@/components/redesign/ui";
import * as I from "@/components/redesign/icons";
import { usePageTitle } from "@/hooks/page-title";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/zustand/userstore";
import { ARRANGEMENTS, MATCHES, RESUMES, SENIORITY, useDemoSession, useDemoStore, type Rules } from "./demo";

type UpdateRules = (patch: Partial<Rules>) => void;
type UpdateTargets = (patch: Partial<Rules["targets"]>) => void;

function Mode({ mode, selected, onSelect, icon, title, body, badge }: {
  mode: Rules["mode"]; selected: boolean; onSelect: (mode: Rules["mode"]) => void;
  icon: ReactNode; title: string; body: string; badge?: string;
}) {
  return (
    <label className={cn("flex cursor-pointer gap-3 rounded-[16px] border p-4 text-left transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-purple-400",
        selected ? "border-purple-300 bg-purple-50/50" : "border-grey-100 hover:bg-grey-25")}>
      <input type="radio" name="autopilot-mode" value={mode} checked={selected} onChange={() => onSelect(mode)} className="sr-only" />
      <span className={cn("mt-0.5 shrink-0 [&_svg]:size-[18px]", selected ? "text-purple-500" : "text-grey-400")}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="ts-sm-bold flex flex-wrap items-center gap-2 text-grey-900">{title}{badge && <Pill tone="purple">{badge}</Pill>}</span>
        <span className="ts-sm mt-0.5 block text-grey-500">{body}</span>
      </span>
      <span aria-hidden className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border",
        selected ? "border-purple-400 bg-purple-400" : "border-grey-200 bg-white")}>
        {selected && <span className="size-1.5 rounded-full bg-white" />}
      </span>
    </label>
  );
}

function ApprovalRules({ rules, update }: { rules: Rules; update: UpdateRules }) {
  const selectMode = (mode: Rules["mode"]) => update({ mode });
  return (
    <Section title="How much Iris decides" lead="Change this any time. Everything Iris sends is in Applications, with the exact answers it gave.">
      <div role="radiogroup" aria-label="Approval mode" className="grid gap-3 md:grid-cols-2">
        <Mode mode="review" selected={rules.mode === "review"} onSelect={selectMode} icon={<I.Matches />}
          title="I approve every application" body="Iris finds roles and lists them in Matches. Nothing is sent until you press Apply." />
        <Mode mode="auto" selected={rules.mode === "auto"} onSelect={selectMode} icon={<I.Autopilot />} badge="Max"
          title="Apply to strong matches on its own" body="Iris sends anything at or above your fit score. Everything below still waits for you." />
      </div>
      {rules.mode === "auto" && (
        <Row label="Minimum fit score" htmlFor="pilot-fit" hint="Matches below this wait in Matches for you.">
          <Range id="pilot-fit" label="Minimum fit score" value={rules.autoThreshold} min={70} max={95}
            onChange={(autoThreshold) => update({ autoThreshold })} format={(value) => `${value}% fit`} />
        </Row>
      )}
      <Row label="Daily limit" htmlFor="pilot-daily-limit" hint="Fewer, better applications get more replies. Most people land between 10 and 20.">
        <Range id="pilot-daily-limit" label="Daily limit" value={rules.dailyLimit} min={3} max={40}
          onChange={(dailyLimit) => update({ dailyLimit })} format={(value) => `${value} a day`} />
      </Row>
    </Section>
  );
}

function TargetRules({ rules, update, updateTargets }: { rules: Rules; update: UpdateRules; updateTargets: UpdateTargets }) {
  const targets = rules.targets;
  return (
    <Section title="What to look for" lead="Iris searches with these every day and scores each role against them and your resume.">
      <Row label="Job titles" htmlFor="pilot-titles" hint="Press Enter after each one.">
        <TagInput id="pilot-titles" label="Job titles" value={targets.titles} onChange={(titles) => updateTargets({ titles })} placeholder="Product Designer" />
      </Row>
      <Row label="Locations" htmlFor="pilot-locations">
        <TagInput id="pilot-locations" label="Locations" value={targets.locations} onChange={(locations) => updateTargets({ locations })} placeholder="Remote, London, Lagos…" />
      </Row>
      <Row label="Work arrangement">
        <Toggles value={targets.arrangements} onChange={(arrangements) => updateTargets({ arrangements })} options={[...ARRANGEMENTS]} />
      </Row>
      <Row label="Seniority">
        <Toggles value={targets.seniority} onChange={(seniority) => updateTargets({ seniority })} options={[...SENIORITY]} />
      </Row>
      <Row label="Minimum salary" htmlFor="pilot-salary" hint="Roles that list less are skipped. Unlisted salaries still show, marked.">
        <div className="flex max-w-[360px] gap-2">
          <NativeSelect aria-label="Currency" className="w-[96px] shrink-0" value={targets.currency}
            onChange={(event) => updateTargets({ currency: event.target.value })}>
            {["USD", "GBP", "EUR", "NGN"].map((currency) => <option key={currency}>{currency}</option>)}
          </NativeSelect>
          <Input id="pilot-salary" inputMode="numeric" className="min-w-0" value={targets.salaryFloor?.toLocaleString() ?? ""} placeholder="90,000"
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, "");
              const amount = digits ? Number(digits) : null;
              if (amount === null || Number.isSafeInteger(amount)) updateTargets({ salaryFloor: amount });
            }} />
        </div>
      </Row>
      <Row label="Posted within">
        <Tabs value={String(targets.postedWithinDays)} onChange={(value) => updateTargets({ postedWithinDays: Number(value) })}
          tabs={["3", "7", "14", "30"].map((days) => ({ value: days, label: `${days} days` }))} />
      </Row>
      <Row label="Visa sponsorship" hint="Skip roles that say they can't sponsor.">
        <label className="ts-sm flex h-[38px] items-center gap-3 text-grey-900">
          <Switch label="I need visa sponsorship" checked={targets.needsSponsorship}
            onChange={(needsSponsorship) => updateTargets({ needsSponsorship })} />I need sponsorship
        </label>
      </Row>
      <Row label="Resume to send" htmlFor="pilot-resume" hint="Iris tailors the summary and skills for each role. Your work history is never changed.">
        <NativeSelect id="pilot-resume" className="max-w-[360px]" value={rules.resumeId ?? ""}
          onChange={(event) => update({ resumeId: event.target.value || null })}>
          <option value="">Your active resume</option>
          {RESUMES.map((resume) => <option key={resume.id} value={resume.id}>{resume.name}</option>)}
        </NativeSelect>
      </Row>
    </Section>
  );
}

function ExclusionRules({ targets, update }: { targets: Rules["targets"]; update: UpdateTargets }) {
  return (
    <Section title="Never apply to" lead="Your current employer, places you've already been through, anything you'd rather not see.">
      <Row label="Companies" htmlFor="pilot-excluded-companies">
        <TagInput id="pilot-excluded-companies" label="Excluded companies" value={targets.excludeCompanies}
          onChange={(excludeCompanies) => update({ excludeCompanies })} placeholder="Company name" />
      </Row>
      <Row label="Words in the posting" htmlFor="pilot-excluded-keywords">
        <TagInput id="pilot-excluded-keywords" label="Excluded keywords" value={targets.excludeKeywords}
          onChange={(excludeKeywords) => update({ excludeKeywords })} placeholder="unpaid, commission only…" />
      </Row>
      <p className="ts-sm flex items-start gap-2 rounded-[10px] bg-grey-25 px-3 py-2.5 text-grey-500 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-grey-400">
        <I.Bulb />Iris never applies to the same role twice, and won't send more than two applications to one company in 30 days.
      </p>
    </Section>
  );
}

function Status({ enabled, rules, onToggle }: { enabled: boolean; rules: Rules; onToggle: () => void }) {
  const hasTitle = rules.targets.titles.length > 0;
  return (
    <AutopilotStrip icon={<I.Autopilot />}
      action={<Btn variant={enabled ? "outline" : "dark"} disabled={!enabled && !hasTitle} onClick={onToggle}
        className="[&_svg]:text-current">{enabled ? <><I.PauseCircle />Pause</> : "Turn on"}</Btn>}>
      <span className="flex flex-wrap items-center gap-x-2" role="status">
        <span className="text-purple-800">{enabled ? "Autopilot is on" : hasTitle ? "Autopilot is paused" : "Autopilot isn't set up yet"}</span>
        <span>{enabled ? `6 of ${rules.dailyLimit} applications today · next search in 2h · last ran 1 hour ago`
          : hasTitle ? "Iris won't search or apply until you turn it back on" : "Add a job title below, then turn it on"}</span>
      </span>
    </AutopilotStrip>
  );
}

function Autopilot({ userId }: { userId: string }) {
  const { rules, enabled, decisions } = useDemoSession(userId);
  const updateSession = useDemoStore((state) => state.updateSession);
  const [draft, setDraft] = useState(rules);
  const dirty = JSON.stringify(draft) !== JSON.stringify(rules);
  const toReview = MATCHES.filter((match) => (decisions[match.id] ?? match.status) === "new").length;

  const update: UpdateRules = (patch) => setDraft((previous) => ({ ...previous, ...patch }));
  const updateTargets: UpdateTargets = (patch) => setDraft((previous) => ({
    ...previous, targets: { ...previous.targets, ...patch },
  }));

  function saveRules() {
    updateSession(userId, (session) => ({ ...session, rules: draft }));
    toast("Rules saved for this preview.");
  }

  function toggle() {
    updateSession(userId, (session) => ({ ...session, enabled: !session.enabled }));
    toast(enabled ? "Autopilot paused in this preview." : "Autopilot is on in this preview.");
  }

  return (
    <Page title="Autopilot" className="mx-auto w-full max-w-[960px] pb-28"
      action={toReview > 0 && <BtnLink to="/matches" variant="outline" size="md" className="[&_svg]:text-current">
        <I.Matches />Review {toReview} match{toReview === 1 ? "" : "es"}
      </BtnLink>}>
      <Status enabled={enabled} rules={rules} onToggle={toggle} />
      <ApprovalRules rules={draft} update={update} />
      <TargetRules rules={draft} update={update} updateTargets={updateTargets} />
      <ExclusionRules targets={draft.targets} update={updateTargets} />
      <SaveBar show={dirty} onDiscard={() => setDraft(rules)} onSave={saveRules} />
    </Page>
  );
}

export default function AutopilotPage() {
  usePageTitle("Autopilot");
  const userId = useUserStore((state) => state.user?.id);
  return userId ? <Autopilot key={userId} userId={userId} /> : null;
}
