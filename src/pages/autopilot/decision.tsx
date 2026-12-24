import { Check } from "lucide-react";
import { Range, Row } from "@/components/redesign/form";
import { cn } from "@/lib/utils";
import { MAX_DAILY_LIMIT, type Recurrence, type Rules } from "@/services/autopilot";
import SearchSchedule from "./recurrence";
import fileCheck from "./assets/file-check-duotone.svg";

const MODES = [
  {
    value: "review",
    title: "I approve every application",
    body: "Review roles in Matches before applying.",
  },
  {
    value: "auto",
    title: "Apply to strong matches on its own",
    body: "Send applications that meet your chosen fit score once auto-apply is available.",
  },
] as const;

const LIMITS = [3, 5, 8, MAX_DAILY_LIMIT];
const LIMIT_MIN = LIMITS[0];

function LimitTrack({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const selected = LIMITS.reduce((best, stop, index) =>
    Math.abs(stop - value) < Math.abs(LIMITS[best] - value) ? index : best, 0);

  function pickStop(track: HTMLDivElement, clientX: number) {
    const { left, width } = track.getBoundingClientRect();
    const index = Math.max(0, Math.min(LIMITS.length - 1, Math.floor((clientX - left) / width * LIMITS.length)));
    if (LIMITS[index] !== value) onChange(LIMITS[index]);
  }

  return (
    <div className="rounded-[12px] bg-grey-50 py-1 pl-1 pr-6">
      <div role="slider" tabIndex={0} aria-label="Daily limit" aria-valuemin={LIMIT_MIN} aria-valuemax={MAX_DAILY_LIMIT}
        aria-valuenow={value} aria-valuetext={`${value} applications per day`}
        className="relative grid h-[25px] touch-none cursor-pointer select-none rounded-[9px] outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
        style={{ gridTemplateColumns: `repeat(${LIMITS.length}, minmax(0, 1fr))` }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.focus();
          event.currentTarget.setPointerCapture(event.pointerId);
          pickStop(event.currentTarget, event.clientX);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) pickStop(event.currentTarget, event.clientX);
        }}
        onKeyDown={(event) => {
          let next: number;
          switch (event.key) {
            case "ArrowRight":
            case "ArrowUp":
              next = LIMITS.find((limit) => limit > value) ?? MAX_DAILY_LIMIT;
              break;
            case "ArrowLeft":
            case "ArrowDown":
              next = LIMITS.filter((limit) => limit < value).at(-1) ?? LIMIT_MIN;
              break;
            case "Home":
              next = LIMIT_MIN;
              break;
            case "End":
              next = MAX_DAILY_LIMIT;
              break;
            default:
              return;
          }
          event.preventDefault();
          if (next !== value) onChange(next);
        }}>
        <span aria-hidden className="absolute inset-y-0 left-0 flex items-center justify-end rounded-[9px] bg-white px-2 shadow-sm motion-safe:transition-[width]"
          style={{ width: `${(selected + 1) / LIMITS.length * 100}%` }}>
          <span className="h-[17px] w-1 rounded-full bg-grey-100" />
        </span>
        {LIMITS.map((limit, index) => (
          <span key={limit} aria-hidden className="relative grid place-items-center">
            {index > selected && <span className="size-2 rounded-full bg-grey-200" />}
          </span>
        ))}
      </div>
    </div>
  );
}

function ApprovalCards({ value, onChange }: { value: Rules["mode"]; onChange: (value: Rules["mode"]) => void }) {
  return (
    <div role="radiogroup" aria-label="Approval mode" className="grid max-w-[844px] gap-3 sm:grid-cols-2">
      {MODES.map(({ value: mode, title, body }) => {
        const selected = value === mode;
        return (
          <label key={mode} className={cn(
            "relative flex cursor-pointer flex-col gap-4 rounded-[24px] border p-6 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-purple-400 max-sm:rounded-[20px] max-sm:p-5",
            selected ? "border-transparent bg-purple-50" : "border-grey-100 hover:bg-grey-25",
          )}>
            <input type="radio" name="autopilot-mode" value={mode} checked={selected} className="absolute inset-0 m-0 size-full cursor-pointer opacity-0"
              aria-labelledby={`pilot-mode-${mode}`} aria-describedby={`pilot-mode-${mode}-description`} onChange={() => onChange(mode)} />
            <span className="flex items-start justify-between">
              <img src={fileCheck} alt="" className="size-8" />
              {selected
                ? <span aria-hidden className="m-0.5 grid size-[17px] place-items-center rounded-full bg-purple-400 text-white">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                : <span aria-hidden className="m-0.5 size-[17px] rounded-full border border-grey-200" />}
            </span>
            <span className="flex flex-col gap-2">
              <span id={`pilot-mode-${mode}`} className="ts-sm-bold flex flex-wrap items-center gap-2 py-0.5 text-grey-900">
                {title}
                {mode === "auto" && <span className="ts-sm rounded-[6px] bg-purple-50 px-1.5 py-0.5 text-purple-600">Max</span>}
              </span>
              <span id={`pilot-mode-${mode}-description`} className="ts-sm text-grey-500">{body}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

export default function DecisionRules({ rules, recurrence, update, updateRecurrence }: {
  rules: Rules;
  recurrence: Recurrence;
  update: (patch: Partial<Rules>) => void;
  updateRecurrence: (patch: Partial<Recurrence>) => void;
}) {
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="ts-md-bold text-grey-900">How much Iris decides</h2>
          <p className="ts-sm text-grey-400">Application automation is coming later. Autopilot currently finds and scores matches.</p>
        </div>
        <ApprovalCards value={rules.mode} onChange={(mode) => update({ mode })} />
        {rules.mode === "auto" && (
          <div className="max-w-[844px]">
            <Row label="Minimum fit score" htmlFor="pilot-fit" hint="Saved for when auto-apply becomes available.">
              <Range id="pilot-fit" label="Minimum fit score" value={rules.autoThreshold} min={70} max={95}
                onChange={(autoThreshold) => update({ autoThreshold })} format={(value) => `${value}% fit`} />
            </Row>
          </div>
        )}
      </section>
      <hr className="border-grey-50" />
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="flex flex-col gap-1">
            <h2 className="ts-md-bold text-grey-900">Daily limit</h2>
            <p className="ts-sm text-grey-400">The maximum number of matches Iris can save in a day.</p>
          </div>
          <span className="shrink-0 text-lg font-semibold tracking-tight text-grey-900 tabular-nums">{rules.dailyLimit} jobs/day</span>
        </div>
        <LimitTrack value={rules.dailyLimit} onChange={(dailyLimit) => update({ dailyLimit })} />
      </section>
      <hr className="border-grey-50" />
      <SearchSchedule value={recurrence} onChange={updateRecurrence} />
    </div>
  );
}
