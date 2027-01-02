import { Globe2, MapPin } from "lucide-react";
import { RadioGroup } from "radix-ui";
import { Row, Section, Switch } from "@/components/redesign/form";
import { Document3, Sparkles } from "@/components/redesign/icons";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ARRANGEMENTS, SENIORITY, type Rules } from "@/services/autopilot";
import { type Resume } from "@/services/resume";
import { MonitoredCompanies } from "./monitored-companies";
import SuggestionTags from "./suggestion-tags";
import { SalaryRanges } from "./salary-ranges";
import { JOB_TITLES, locationCountryCode, PLACES, POPULAR_PLACES, POPULAR_TITLES } from "./suggestions";

const ACTIVE_RESUME = "active";
const AUTO_SELECT_RESUME = "auto-select";
const AUTO_SELECT_LABEL = "Pick automatically";
const SELECT_CONTENT = "iris-redesign min-w-(--radix-select-trigger-width) max-w-(--radix-select-content-available-width) rounded-[12px] border-grey-100 bg-white";
const CHIP = "ts-sm inline-flex h-8 items-center rounded-[10px] px-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-purple-400";
const CHIP_OFF = "bg-grey-50 text-grey-600 hover:bg-grey-100";
const CHIP_ON = "bg-purple-400 text-white";
type UpdateTargets = (patch: Partial<Rules["targets"]>) => void;

function Flag({ code }: { code: string }) {
  const flag = String.fromCodePoint(...Array.from(code, (letter) => letter.charCodeAt(0) + 127397));
  return <span aria-hidden className="shrink-0 text-base leading-none">{flag}</span>;
}

function locationIcon(label: string) {
  if (/^remote\b/i.test(label)) return <Globe2 aria-hidden className="size-4 shrink-0" />;
  const code = locationCountryCode(label);
  return code ? <Flag code={code} /> : <MapPin aria-hidden className="size-4 shrink-0 text-grey-400" />;
}

function PreferenceChips<T extends string>({ label, value, onChange, options }: {
  label: string;
  value: T[];
  onChange: (value: T[]) => void;
  options: readonly { value: T; label: string }[];
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(({ value: option, label: text }) => {
        const selected = value.includes(option);
        return (
          <button key={option} type="button" aria-pressed={selected} className={cn(CHIP, selected ? CHIP_ON : CHIP_OFF)}
            onClick={() => onChange(selected ? value.filter((item) => item !== option) : [...value, option])}>
            {text}
          </button>
        );
      })}
    </div>
  );
}

function PostedWithin({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <RadioGroup.Root aria-label="Posted within" value={String(value)} onValueChange={(days) => onChange(Number(days))} className="flex flex-wrap gap-2">
      {[3, 7, 14, 30].map((days) => (
        <RadioGroup.Item key={days} value={String(days)} className={cn(CHIP, days === value ? CHIP_ON : CHIP_OFF)}>
          {days} days
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

type ResumePreference = Pick<Rules, "resumeId" | "resumeAutoSelect">;

function ResumePicker({ preference, resumes, onChange }: {
  preference: ResumePreference;
  resumes: Resume[];
  onChange: (preference: ResumePreference) => void;
}) {
  const { resumeId, resumeAutoSelect } = preference;
  const resume = resumeId ? resumes.find(({ id }) => id === resumeId) : resumes.find(({ isActive }) => isActive);
  const value = resumeAutoSelect ? AUTO_SELECT_RESUME : resumeId ?? ACTIVE_RESUME;
  const label = resumeAutoSelect ? AUTO_SELECT_LABEL
    : resume?.displayName || resume?.fileName || (resumeId ? "Selected resume" : "Use active resume");

  return (
    <Select value={resumes.length ? value : ""} disabled={!resumes.length} onValueChange={(id) => onChange({
      resumeId: id === ACTIVE_RESUME || id === AUTO_SELECT_RESUME ? null : id,
      resumeAutoSelect: id === AUTO_SELECT_RESUME,
    })}>
      <SelectTrigger id="pilot-resume" size="form" className="w-full max-w-[360px] [&>[data-slot=select-value]]:min-w-0">
        <SelectValue placeholder="No resume yet">
          {resumes.length > 0 && (
            <>
              {resumeAutoSelect ? <Sparkles aria-hidden className="size-4 shrink-0 text-grey-500" /> : <Document3 aria-hidden className="size-4 shrink-0 text-grey-500" />}
              <span className="truncate">{label}</span>
            </>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" align="start" className={SELECT_CONTENT}>
        <SelectGroup>
          <SelectItem value={AUTO_SELECT_RESUME} textValue={AUTO_SELECT_LABEL} className="ts-sm">
            <Sparkles aria-hidden className="size-4 shrink-0 text-grey-500" />{AUTO_SELECT_LABEL}
          </SelectItem>
          <SelectItem value={ACTIVE_RESUME} className="ts-sm">
            <Document3 aria-hidden className="size-4 shrink-0 text-grey-500" />Use active resume
          </SelectItem>
          {resumes.map(({ id, displayName, fileName }) => (
            <SelectItem key={id} value={id} textValue={displayName || fileName} className="ts-sm wrap-anywhere">
              <Document3 aria-hidden className="size-4 shrink-0 text-grey-500" />{displayName || fileName}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export default function Preferences({ rules, resumes, update, updateTargets }: {
  rules: Rules;
  resumes: Resume[];
  update: (patch: Partial<Rules>) => void;
  updateTargets: UpdateTargets;
}) {
  const { targets } = rules;
  return (
    <Section title="What to look for" lead="Iris searches on your selected days and scores each role against these preferences and your resume." className="max-w-[960px]">
      <Row label="Job titles" htmlFor="pilot-titles" hint="Iris searches each title and close variants, like Senior or II. Pick a suggestion or enter your own.">
        <SuggestionTags id="pilot-titles" label="Job titles" value={targets.titles} onChange={(titles) => updateTargets({ titles })}
          placeholder="Start typing a job title" options={JOB_TITLES} popular={POPULAR_TITLES} />
      </Row>
      <Row label="Monitored companies" htmlFor="pilot-monitored-companies" hint="Iris checks these companies first.">
        <MonitoredCompanies id="pilot-monitored-companies" companies={targets.monitoredCompanies}
          onChange={(monitoredCompanies) => updateTargets({ monitoredCompanies })} />
      </Row>
      <Row label="Locations" htmlFor="pilot-locations" hint="A whole country, a city, or Remote.">
        <SuggestionTags id="pilot-locations" label="Locations" value={targets.locations} onChange={(locations) => updateTargets({ locations })}
          placeholder="Remote, a country or a city" options={PLACES} popular={POPULAR_PLACES} icon={locationIcon} />
      </Row>
      <Row label="Work arrangement">
        <PreferenceChips label="Work arrangement" value={targets.arrangements}
          onChange={(arrangements) => updateTargets({ arrangements })} options={ARRANGEMENTS} />
      </Row>
      <Row label="Seniority">
        <PreferenceChips label="Seniority" value={targets.seniority} onChange={(seniority) => updateTargets({ seniority })} options={SENIORITY} />
      </Row>
      <Row label="Salary range" htmlFor="pilot-salary" hint="Yearly. Iris looks for roles that overlap your ranges. Leave both ends blank for no preference.">
        <SalaryRanges id="pilot-salary" ranges={targets.salaryRanges} onChange={(salaryRanges) => updateTargets({ salaryRanges })} />
      </Row>
      <Row label="Posted within">
        <PostedWithin value={targets.postedWithinDays} onChange={(postedWithinDays) => updateTargets({ postedWithinDays })} />
      </Row>
      <Row label="Visa sponsorship" hint="Skip roles that say they can't sponsor.">
        <label className="ts-sm flex h-[38px] items-center gap-3 text-grey-900">
          <Switch label="I need visa sponsorship" checked={targets.needsSponsorship}
            onChange={(needsSponsorship) => updateTargets({ needsSponsorship })} />I need sponsorship
        </label>
      </Row>
      <Row label="Resume to match with" htmlFor="pilot-resume" hint="Choose a resume for matching, or let Iris pick the best fit for each role.">
        <ResumePicker preference={rules} resumes={resumes} onChange={update} />
      </Row>
    </Section>
  );
}
