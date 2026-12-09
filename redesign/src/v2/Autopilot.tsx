// Autopilot in the Section 2 language: the purple strip for status, settings rows (label left, control right),
// chips for targets, and the shared dark save bar. Same data and rules as the old page.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { api, type Arrangement, type Autopilot as Pilot, type Seniority } from "@/lib/api";
import { useResumes } from "@/components/resumes";
import { useHasPlan, useUpgrade } from "@/components/billing";
import { ago, AutopilotStrip, Btn, cn, Page, Pill, Shimmer, Tabs } from "./ui";
import { Input, Range, Row, SaveBar, Section, Select, Switch, TagInput, Toggles } from "./form";
import * as I from "./icons";

const until = (iso: string | null) => {
  if (!iso) return "";
  const mins = Math.max(1, Math.round((+new Date(iso) - Date.now()) / 6e4));
  return mins < 60 ? `in ${mins} min` : `in ${Math.round(mins / 60)}h`;
};

/** One of the two approval modes. Selected: Purple/300 border on a Purple/50 wash. */
function Mode({ on, onClick, icon, title, body, badge, children }: { on: boolean; onClick: () => void; icon: ReactNode; title: string; body: string; badge?: string; children?: ReactNode }) {
  return (
    <div role="radio" aria-checked={on} tabIndex={0} onClick={onClick} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onClick()}
      className={cn("flex cursor-pointer gap-3 rounded-[16px] border p-4 transition-colors", on ? "border-purple-300 bg-purple-50/50" : "border-grey-100 hover:bg-grey-25")}>
      <span className={cn("mt-0.5 shrink-0 [&_svg]:size-[18px]", on ? "text-purple-500" : "text-grey-400")}>{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="ts-sm-bold flex items-center gap-2 text-grey-900">{title}{badge && <Pill tone="purple">{badge}</Pill>}</div>
        <p className="ts-sm mt-0.5 text-grey-500">{body}</p>
        {children}
      </div>
      <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border", on ? "border-purple-400 bg-purple-400" : "border-grey-200 bg-white")}>
        {on && <span className="size-1.5 rounded-full bg-white" />}
      </span>
    </div>
  );
}

export default function Autopilot() {
  const qc = useQueryClient();
  const pilot = useQuery({ queryKey: ["autopilot"], queryFn: api.autopilot });
  const matches = useQuery({ queryKey: ["matches"], queryFn: api.matches });
  const hasPro = useHasPlan("pro");
  const hasMax = useHasPlan("max");
  const upgrade = useUpgrade();
  const resumes = useResumes();
  const [draft, setDraft] = useState<Pilot | null>(null);
  useEffect(() => { if (pilot.data) setDraft(pilot.data); }, [pilot.data]);

  const save = useMutation({
    mutationFn: (p: Partial<Pilot>) => api.patchAutopilot(p),
    onSuccess: (d) => { qc.setQueryData(["autopilot"], d); qc.invalidateQueries({ queryKey: ["matches"] }); },
    onError: () => toast.error("Couldn't save your rules"),
  });

  if (!draft || !pilot.data) {
    return <Page title="Autopilot" className="mx-auto w-full max-w-[960px]"><Shimmer className="h-12" /><Shimmer className="h-80" /></Page>;
  }

  const p = pilot.data;
  const t = draft.targets;
  const setT = (patch: Partial<Pilot["targets"]>) => setDraft({ ...draft, targets: { ...t, ...patch } });
  const dirty = JSON.stringify({ ...draft, enabled: 0 }) !== JSON.stringify({ ...p, enabled: 0 });
  const canStart = t.titles.length > 0;
  const toReview = matches.data?.filter((m) => m.status === "new").length ?? 0;
  const toggle = (on: boolean) => {
    if (on && !hasPro) return upgrade({ need: "pro", why: "Autopilot is on Pro. Iris searches every day with your rules and lists what fits for you to approve." });
    save.mutate({ ...draft, enabled: on });
    toast(on ? "Autopilot is on" : "Autopilot paused. Nothing new will be sent.");
  };

  return (
    <Page title="Autopilot" className="mx-auto w-full max-w-[960px] pb-28"
      action={toReview > 0 ? <Link to="/matches"><Btn variant="outline" size="md"><I.Matches />Review {toReview} match{toReview === 1 ? "" : "es"}</Btn></Link> : undefined}>
      <AutopilotStrip icon={<I.Autopilot />}
        action={<Btn variant={p.enabled ? "outline" : "dark"} disabled={!canStart} onClick={() => toggle(!p.enabled)}>{p.enabled ? <><I.PauseCircle />Pause</> : "Turn on"}</Btn>}>
        <span className="flex flex-wrap items-center gap-x-2">
          <span className="text-purple-800">{p.enabled ? "Autopilot is on" : canStart ? "Autopilot is paused" : "Autopilot isn't set up yet"}</span>
          <span>{p.enabled ? `${p.todayCount} of ${p.dailyLimit} applications today · next search ${until(p.nextRunAt)}${p.lastRunAt ? ` · last ran ${ago(p.lastRunAt)}` : ""}`
            : canStart ? "Iris won't search or apply until you turn it back on" : "Add a job title below, then turn it on"}</span>
        </span>
      </AutopilotStrip>

      <Section title="How much Iris decides" lead="Change this any time. Everything Iris sends is in Applications, with the exact answers it gave.">
        <div role="radiogroup" aria-label="Approval mode" className="grid gap-3 md:grid-cols-2">
          <Mode on={draft.mode === "review"} onClick={() => setDraft({ ...draft, mode: "review" })} icon={<I.Matches />}
            title="I approve every application" body="Iris finds roles and lists them in Matches. Nothing is sent until you press Apply." />
          <Mode on={draft.mode === "auto"} icon={<I.Autopilot />} badge={hasMax ? undefined : "Max"}
            onClick={() => (hasMax ? setDraft({ ...draft, mode: "auto" }) : upgrade({ need: "max", why: "Auto-send is on Max. Iris sends matches above your fit score without waiting, and still holds everything below it for you." }))}
            title="Apply to strong matches on its own" body="Iris sends anything at or above your fit score. Everything below still waits for you." />
        </div>
        {draft.mode === "auto" && (
          <Row label="Minimum fit score" hint="Matches below this wait in Matches for you.">
            <Range label="Minimum fit score" value={draft.autoThreshold} min={70} max={95} onChange={(v) => setDraft({ ...draft, autoThreshold: v })} format={(v) => `${v}% fit`} />
          </Row>
        )}
        <Row label="Daily limit" hint="Fewer, better applications get more replies. Most people land between 10 and 20.">
          <Range label="Daily limit" value={draft.dailyLimit} min={3} max={40} onChange={(v) => setDraft({ ...draft, dailyLimit: v })} format={(v) => `${v} a day`} />
        </Row>
      </Section>

      <Section title="What to look for" lead="Iris searches with these every day and scores each role against them and your resume.">
        <Row label="Job titles" hint="Press Enter after each one."><TagInput label="Job titles" value={t.titles} onChange={(v) => setT({ titles: v })} placeholder="Product Designer" /></Row>
        <Row label="Locations"><TagInput label="Locations" value={t.locations} onChange={(v) => setT({ locations: v })} placeholder="Remote, London, Lagos…" /></Row>
        <Row label="Work arrangement">
          <Toggles value={t.arrangements} onChange={(v) => setT({ arrangements: v as Arrangement[] })} options={[{ value: "remote", label: "Remote" }, { value: "hybrid", label: "Hybrid" }, { value: "in_office", label: "In office" }]} />
        </Row>
        <Row label="Seniority">
          <Toggles value={t.seniority} onChange={(v) => setT({ seniority: v as Seniority[] })} options={[{ value: "junior", label: "Junior" }, { value: "mid", label: "Mid" }, { value: "senior", label: "Senior" }, { value: "lead", label: "Lead" }]} />
        </Row>
        <Row label="Minimum salary" hint="Roles that list less are skipped. Unlisted salaries still show, marked.">
          <div className="flex max-w-[360px] gap-2">
            <Select aria-label="Currency" className="w-[96px] shrink-0" value={t.currency} onChange={(e) => setT({ currency: e.target.value })}>{["USD", "GBP", "EUR", "NGN"].map((c) => <option key={c}>{c}</option>)}</Select>
            <Input inputMode="numeric" aria-label="Minimum salary" value={t.salaryFloor ? t.salaryFloor.toLocaleString() : ""} placeholder="90,000"
              onChange={(e) => setT({ salaryFloor: e.target.value ? +e.target.value.replace(/\D/g, "") : null })} />
          </div>
        </Row>
        <Row label="Posted within">
          <Tabs value={String(t.postedWithinDays)} onChange={(v) => setT({ postedWithinDays: +v })} tabs={["3", "7", "14", "30"].map((d) => ({ value: d, label: `${d} days` }))} />
        </Row>
        <Row label="Visa sponsorship" hint="Skip roles that say they can't sponsor.">
          <label className="ts-sm flex h-[38px] items-center gap-3 text-grey-900">
            <Switch label="I need visa sponsorship" checked={t.needsSponsorship} onChange={(v) => setT({ needsSponsorship: v })} />I need sponsorship
          </label>
        </Row>
        <Row label="Resume to send" hint="Iris tailors the summary and skills for each role. Your work history is never changed.">
          <Select className="max-w-[360px]" value={draft.resumeId ?? ""} onChange={(e) => setDraft({ ...draft, resumeId: e.target.value || null })}>
            <option value="">Your active resume</option>
            {resumes.data?.map((r) => <option key={r.id} value={r.id}>{r.displayName ?? r.fileName}</option>)}
          </Select>
        </Row>
      </Section>

      <Section title="Never apply to" lead="Your current employer, places you've already been through, anything you'd rather not see.">
        <Row label="Companies"><TagInput label="Excluded companies" value={t.excludeCompanies} onChange={(v) => setT({ excludeCompanies: v })} placeholder="Company name" /></Row>
        <Row label="Words in the posting"><TagInput label="Excluded keywords" value={t.excludeKeywords} onChange={(v) => setT({ excludeKeywords: v })} placeholder="unpaid, commission only…" /></Row>
        <p className="ts-sm flex items-start gap-2 rounded-[10px] bg-grey-25 px-3 py-2.5 text-grey-500 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-grey-400">
          <I.Bulb />Iris never applies to the same role twice, and won't send more than two applications to one company in 30 days.
        </p>
      </Section>

      <SaveBar show={dirty} saving={save.isPending} onDiscard={() => setDraft(p)}
        onSave={() => save.mutate(draft, { onSuccess: () => toast("Rules saved. They apply from the next search.") })} />
    </Page>
  );
}
