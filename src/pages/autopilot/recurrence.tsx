import { Input, Row } from "@/components/redesign/form";
import { cn } from "@/lib/utils";
import { type Recurrence } from "@/services/autopilot";

const DAYS = [
  { day: 1, label: "Monday" },
  { day: 2, label: "Tuesday" },
  { day: 3, label: "Wednesday" },
  { day: 4, label: "Thursday" },
  { day: 5, label: "Friday" },
  { day: 6, label: "Saturday" },
  { day: 0, label: "Sunday" },
];

export default function SearchSchedule({ value, onChange }: {
  value: Recurrence;
  onChange: (changes: Partial<Recurrence>) => void;
}) {
  function toggle(day: number) {
    const weekdays = value.weekdays.includes(day)
      ? value.weekdays.filter((selected) => selected !== day)
      : [...value.weekdays, day].sort((a, b) => a - b);
    onChange({ weekdays });
  }

  return (
    <section className="flex flex-col gap-4" aria-labelledby="autopilot-search-schedule">
      <h2 id="autopilot-search-schedule" className="ts-md-bold text-grey-900">Search schedule</h2>
      <div className="max-w-[844px]">
        <Row label="Repeat" hint={value.weekdays.length ? "Once on each selected day." : "Choose at least one day."}>
          <div role="group" aria-label="Search days" className="flex flex-wrap gap-1.5">
            {DAYS.map(({ day, label }) => (
              <button key={day} type="button" aria-label={label} aria-pressed={value.weekdays.includes(day)}
                onClick={() => toggle(day)}
                className={cn("ts-sm grid size-9 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400",
                  value.weekdays.includes(day) ? "bg-purple-400 text-white" : "bg-grey-50 text-grey-600 hover:bg-grey-100")}>
                {label.slice(0, 1)}
              </button>
            ))}
          </div>
        </Row>
        <Row label="Search time" htmlFor="autopilot-search-time" hint="Searches can start up to 15 minutes after the selected time.">
          <div className="flex flex-wrap items-center gap-3">
            <Input id="autopilot-search-time" type="time" required value={value.localTime}
              onChange={(event) => onChange({ localTime: event.target.value })} className="w-36" />
            <span className="ts-sm text-grey-500">{value.timeZone.replace(/_/g, " ")}</span>
          </div>
        </Row>
      </div>
    </section>
  );
}
