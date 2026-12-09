import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check } from "@/ui/icons";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { normalise, ProfileSkeleton, SECTIONS, validate, type Errors } from "@/components/profile-form";
import { api, type Profile } from "@/lib/api";
import { Button, cn } from "@/ui";
import { OnboardingFrame } from "./Layout";
import { useBuild } from "@/lib/build";

export default function ProfileStep() {
  const nav = useNavigate();
  const suggested = useBuild() === "suggested";
  const qc = useQueryClient();
  const { data, isPending } = useQuery({ queryKey: ["profile"], queryFn: api.profile });
  const [v, setV] = useState<Profile | null>(null);
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [e, setE] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (data && !v) setV(normalise(data)); }, [data, v]);
  const section = SECTIONS[i];
  const last = i === SECTIONS.length - 1;
  const set = (patch: Partial<Profile>) => setV((cur) => ({ ...(cur as Profile), ...patch }));

  async function next() {
    if (!v) return;
    const errs = validate(v, section.fields);
    setE(errs);
    if (Object.keys(errs).length) {
      toast.error("A few answers need a look.");
      const first = Object.keys(errs)[0];
      document.getElementById(first === "dateOfBirth" ? "dob" : first)?.focus();
      return;
    }
    if (!last) { setDir(1); setI(i + 1); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setSaving(true);
    try {
      await api.saveProfile(v);
      await qc.invalidateQueries({ queryKey: ["me"] });
      toast.success("You're all set");
      nav(suggested ? "/setup/search" : "/dashboard", { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save your profile.");
    } finally { setSaving(false); }
  }

  return (
    <OnboardingFrame step={2} total={suggested ? 3 : 2} wide title="Your application profile"
      lead="Answer once. Iris uses this for every form so you never type it again."
      onBack={i > 0 ? () => { setDir(-1); setI(i - 1); setE({}); } : () => nav("/onboarding/resume")}>
      <ol className="mb-8 flex flex-wrap gap-x-5 gap-y-2" aria-label="Sections">
        {SECTIONS.map((s, k) => (
          <li key={s.id} aria-current={k === i ? "step" : undefined}
            className={cn("flex items-center gap-2 text-[13.5px]", k === i ? "text-ink" : k < i ? "text-ink/55" : "text-ink/35")}>
            <span className={cn("grid size-5 place-items-center rounded-full text-[11px] tabular-nums",
              k < i ? "bg-iris text-white" : k === i ? "bg-ink text-white" : "bg-ink/[0.07]")}>
              {k < i ? <Check className="size-3" /> : k + 1}
            </span>
            {s.title}
          </li>
        ))}
      </ol>

      <div className="rounded-2xl border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-7">
        {isPending || !v ? <ProfileSkeleton /> : (
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div key={section.id} custom={dir}
              initial={{ opacity: 0, x: dir * 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -12, transition: { duration: 0.12 } }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
              <h2 className="text-[17px] font-semibold tracking-[-0.015em]">{section.title}</h2>
              <p className="mb-6 mt-1 text-[14px] text-ink/50">{section.lead}</p>
              <section.Body v={v} set={set} e={e} />
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <span className="text-[13px] text-ink/40">You can change any of this later in Settings.</span>
        <Button size="lg" onClick={next} loading={saving} disabled={isPending || !v}>
          {last ? "Finish setup" : "Continue"}{!saving && <ArrowRight />}
        </Button>
      </div>
    </OnboardingFrame>
  );
}
