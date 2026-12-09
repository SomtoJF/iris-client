import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "@/ui/icons";
import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { api, type Arrangement, type Autopilot } from "@/lib/api";
import { useBuild } from "@/lib/build";
import { Button, Chips, Field, Input, Select, TagInput } from "@/ui";
import { OnboardingFrame } from "./Layout";

/** Suggested build, step 3: the rules Autopilot searches with. Skippable; everything is editable later. */
export default function SearchStep() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const build = useBuild();
  const pilot = useQuery({ queryKey: ["autopilot"], queryFn: api.autopilot });
  const [t, setT] = useState<Autopilot["targets"] | null>(null);
  useEffect(() => { if (pilot.data && !t) setT(pilot.data.targets); }, [pilot.data, t]);
  const save = useMutation({
    mutationFn: () => api.patchAutopilot({ targets: t! }),
    onSuccess: (d) => { qc.setQueryData(["autopilot"], d); nav("/dashboard", { replace: true }); },
  });
  if (build !== "suggested") return <Navigate to="/dashboard" replace />;
  return (
    <OnboardingFrame step={3} total={3} title="What are you looking for?" lead="Iris searches with this every day and shows you what fits. You can change it any time.">
      {t && (
        <form className="grid gap-6" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <Field label="Job titles" hint="Press Enter after each one."><TagInput label="Job titles" value={t.titles} onChange={(v) => setT({ ...t, titles: v })} placeholder="Product Designer" /></Field>
          <Field label="Locations"><TagInput label="Locations" value={t.locations} onChange={(v) => setT({ ...t, locations: v })} placeholder="Remote, London…" /></Field>
          <Field label="Work arrangement">
            <Chips multiple value={t.arrangements} onChange={(v) => setT({ ...t, arrangements: v as Arrangement[] })} options={[{ value: "remote", label: "Remote" }, { value: "hybrid", label: "Hybrid" }, { value: "in_office", label: "In office" }]} />
          </Field>
          <Field label="Minimum salary" optional>
            <div className="flex gap-2">
              <div className="w-[92px] shrink-0"><Select aria-label="Currency" value={t.currency} onChange={(e) => setT({ ...t, currency: e.target.value })}>{["USD", "GBP", "EUR", "NGN"].map((c) => <option key={c}>{c}</option>)}</Select></div>
              <Input aria-label="Minimum salary" inputMode="numeric" value={t.salaryFloor ? t.salaryFloor.toLocaleString() : ""} onChange={(e) => setT({ ...t, salaryFloor: e.target.value ? +e.target.value.replace(/\D/g, "") : null })} />
            </div>
          </Field>
          <div className="flex items-center justify-between gap-3 border-t border-line pt-6">
            <button type="button" onClick={() => nav("/dashboard", { replace: true })} className="text-[14px] text-ink/50 hover:text-ink">Skip for now</button>
            <Button type="submit" size="lg" loading={save.isPending} disabled={!t.titles.length}>Save and continue <ArrowRight /></Button>
          </div>
        </form>
      )}
    </OnboardingFrame>
  );
}
