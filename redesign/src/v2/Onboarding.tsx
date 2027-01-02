// Onboarding for the Suggested build: resume → application profile → what you're looking for.
// One frame for all three: wordmark and log out on top, one three-step track, a left-aligned title, the step's
// content, and one action row at the bottom. The profile has three short pages; its bar fills a third at a time. Same tokens and form kit as the app.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { TextMorph } from "torph/react";
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Navigate, useNavigate } from "react-router";
import { toast } from "sonner";
import { normalise, type Errors } from "@/components/profile-form";
import { useResumes } from "@/components/resumes";
import { api, type Arrangement, type Autopilot, type Profile } from "@/lib/api";
import { FullScreenLoader, useMe } from "@/lib/session";
import { ago, AutopilotStrip, Btn, cn, Pill, Shimmer } from "./ui";
import { Field, Note, Toggles } from "./form";
import { SalaryRange, salaryText, SuggestTags } from "./pickers";
import { JOB_TITLES, PLACES, PlaceIcon, POPULAR_PLACES, POPULAR_TITLES } from "./places";
import { check, PROFILE_SECTIONS } from "./profile-fields";
import { syncProfile } from "./rules";
import { Wordmark } from "./Landing";
import * as I from "./icons";

const STEPS = ["Resume", "Profile", "Your search"];
const ease = [0.22, 1, 0.36, 1] as const;

/** `part` is how far through the current step you are, for the step that has pages: [page, pages]. */
function Track({ step, part }: { step: number; part?: [number, number] }) {
  return (
    <ol className="flex items-center gap-2" aria-label={`Step ${step} of ${STEPS.length}`}>
      {STEPS.map((s, i) => {
        const n = i + 1, done = n < step, on = n === step;
        return (
          <li key={s} aria-current={on ? "step" : undefined} className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="h-1 overflow-hidden rounded-full bg-grey-50">
              <motion.div className="h-full origin-left rounded-full bg-purple-400" initial={{ scaleX: done ? 1 : 0 }} animate={{ scaleX: done ? 1 : on ? (part ? part[0] / part[1] : 1) : 0 }} transition={{ duration: 0.4, ease, delay: on ? 0.1 : 0 }} />
            </div>
            <span className={cn("ts-xs flex items-center gap-1 truncate", on ? "text-grey-900" : done ? "text-grey-500" : "text-grey-400")}>
              {done && <I.CheckFill className="size-3.5 text-purple-400" />}{s}{on && part && <span className="tabular-nums text-grey-400">{part[0]} of {part[1]}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function OnboardingFrame({ step, part, title, lead, children, actions }: { step: number; part?: [number, number]; title: string; lead: ReactNode; children: ReactNode; actions?: ReactNode }) {
  const qc = useQueryClient();
  const nav = useNavigate();
  async function logout() { await api.logout().catch(() => {}); qc.clear(); nav("/login"); }
  return (
    <div className="v2 flex min-h-svh flex-col bg-white">
      <header className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-5 sm:px-8">
        <Wordmark />
        <Btn variant="ghost" onClick={logout}><I.Logout />Log out</Btn>
      </header>
      <main className="mx-auto w-full max-w-[640px] flex-1 px-5 pb-28 pt-8 sm:pt-12">
        <Track step={step} part={part} />
        <motion.div key={title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease }} className="mt-10">
          <h1 className="font-[family-name:var(--font-title)] text-[28px] font-semibold leading-[34px] tracking-[-0.03em] text-grey-900">{title}</h1>
          <p className="ts-sm mt-1.5 max-w-[520px] font-normal text-grey-500">{lead}</p>
          <div className="mt-8">{children}</div>
        </motion.div>
      </main>
      {actions && (
        <div className="sticky bottom-0 border-t border-grey-50 bg-white/90 backdrop-blur">
          <div className="mx-auto flex h-16 w-full max-w-[640px] items-center justify-between gap-3 px-5">{actions}</div>
        </div>
      )}
    </div>
  );
}

const Spinner = () => <I.Loading className="animate-spin" />;

// ---------- 1. Resume

const TYPES = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
const KB = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} KB`);

function Dropzone({ onFile, busy, small }: { onFile: (f: File) => void; busy: boolean; small?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const take = (f?: File | null) => {
    if (!f) return;
    if (!TYPES.includes(f.type)) return toast.error("Use a PDF, DOC or DOCX file.");
    if (f.size > 2 * 1024 * 1024) return toast.error("That file is over 2 MB.");
    onFile(f);
  };
  return (
    <button type="button" disabled={busy} onClick={() => input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e: DragEvent) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}
      className={cn("flex w-full flex-col items-center rounded-[16px] border border-dashed px-6 text-center transition-colors", small ? "py-6" : "py-12",
        over ? "border-purple-300 bg-purple-50/60" : "border-grey-200 bg-grey-25 hover:border-grey-300", busy && "cursor-progress")}>
      <span className={cn("grid size-11 place-items-center rounded-[12px] border border-grey-100 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] [&_svg]:size-5", over ? "text-purple-400" : "text-grey-500")}>
        {busy ? <Spinner /> : <I.Upload />}
      </span>
      <span className="ts-sm mt-4 text-grey-900"><TextMorph>{busy ? "Uploading your resume" : over ? "Drop to upload" : small ? "Add another resume" : "Drop your resume here, or choose a file"}</TextMorph></span>
      <span className="ts-xs mt-1 text-grey-400">PDF, DOC or DOCX, up to 2 MB</span>
      <input ref={input} type="file" hidden accept=".pdf,.doc,.docx" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
    </button>
  );
}

export function ResumeStep() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const { data: resumes, isPending } = useResumes();
  const upload = useMutation({
    mutationFn: (f: File) => api.uploadResume(f, true),
    onSuccess: async () => { toast("Resume uploaded"); await qc.invalidateQueries({ queryKey: ["resumes"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Upload failed"),
  });
  const has = !!resumes?.length;
  const next = async () => { await qc.invalidateQueries({ queryKey: ["me"] }); nav("/onboarding/application"); };

  return (
    <OnboardingFrame step={1} title="Add your resume" lead="Iris reads it to fill in applications and write cover letters. You can add versions for different kinds of roles later."
      actions={<><span className="ts-xs text-grey-400">{has ? "Your default resume is used unless you pick another." : "You need one to continue."}</span>
        <Btn variant="dark" size="md" disabled={!has} onClick={next}><TextMorph>Continue</TextMorph><I.ArrowRight /></Btn></>}>
      <Dropzone onFile={(f) => upload.mutate(f)} busy={upload.isPending} small={has} />
      {(isPending || has) && (
        <div className="mt-6 flex flex-col">
          <div className="ts-sm mb-2 text-grey-500">Uploaded</div>
          {isPending ? <Shimmer className="h-[60px]" /> : resumes!.map((r) => (
            <motion.div key={r.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease }}
              className="flex h-[60px] items-center gap-3 border-b border-grey-50 px-1">
              <span className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-grey-50 text-grey-500 [&_svg]:size-[18px]"><I.Document3 /></span>
              <div className="min-w-0 flex-1">
                <div className="ts-sm flex items-center gap-2 text-grey-900"><span className="truncate">{r.displayName ?? r.fileName}</span>{r.isActive && <Pill tone="green">Default</Pill>}</div>
                <div className="ts-xs truncate text-grey-400">{KB(r.fileSize)} · added {ago(r.createdAt)}</div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </OnboardingFrame>
  );
}

// ---------- 2. Application profile, one section at a time

/** Fields whose input has a shorter id than their name, so an error can put the cursor in the right one. */
const FIELD_ID: Record<string, string> = { dateOfBirth: "dob", countryOfResidence: "cor", countriesOfCitizenship: "coc", linkedinUrl: "li", portfolioLink: "pf" };

export function ProfileStep() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const { data, isPending } = useQuery({ queryKey: ["profile"], queryFn: api.profile });
  const [v, setV] = useState<Profile | null>(null);
  const [i, setI] = useState(0);
    const [e, setE] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const me = useMe().data;
  // Start from what sign-up (or Google) already told us. Every field can still be changed.
  useEffect(() => {
    if (!data || !me || v) return;
    const p = normalise(data);
    setV({ ...p, firstName: p.firstName || me.firstName, lastName: p.lastName || me.lastName, email: p.email || me.email });
  }, [data, me, v]);
  const section = PROFILE_SECTIONS[i];
  const last = i === PROFILE_SECTIONS.length - 1;
  const set = (patch: Partial<Profile>) => setV((cur) => ({ ...(cur as Profile), ...patch }));
  const go = (to: number) => { setI(to); setE({}); window.scrollTo({ top: 0, behavior: "smooth" }); };

  async function next() {
    if (!v) return;
    const errs = check(v, section.fields);
    setE(errs);
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      document.getElementById(FIELD_ID[first] ?? first)?.focus();
      return;
    }
    if (!last) return go(i + 1);
    setSaving(true);
    try {
      await api.saveProfile(v);
      // Leave first: refreshing "me" marks onboarding done, and this page's guard would send us to Overview.
      nav("/setup/search", { replace: true });
      qc.invalidateQueries({ queryKey: ["me"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save your profile.");
      setSaving(false);
    }
  }

  return (
    <OnboardingFrame step={2} part={[i + 1, PROFILE_SECTIONS.length]} title={section.title} lead={section.lead}
      actions={<>
        <Btn variant="outline" size="md" onClick={() => (i > 0 ? go(i - 1) : nav("/onboarding/resume"))}><I.ArrowLeft />Back</Btn>
        <Btn variant="dark" size="md" onClick={next} disabled={isPending || !v || saving}>{saving && <Spinner />}<TextMorph>{saving ? "Saving" : last ? "Save and continue" : "Continue"}</TextMorph>{!saving && <I.ArrowRight />}</Btn>
      </>}>
      {isPending || !v ? <div className="grid gap-4"><Shimmer className="h-[38px]" /><Shimmer className="h-[38px]" /><Shimmer className="h-[38px]" /></div>
        : <div key={section.id} className="rise-in-deep"><section.Body v={v} set={set} e={e} /></div>}
    </OnboardingFrame>
  );
}

// ---------- 3. What you're looking for (Autopilot targets)

export function SearchStep() {
  const me = useMe();
  if (me.isPending) return <FullScreenLoader />;
  if (!me.data) return <Navigate to="/login" replace />;
  return <SearchForm />;
}

function SearchForm() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const pilot = useQuery({ queryKey: ["autopilot"], queryFn: api.autopilot });
  const [t, setT] = useState<Autopilot["targets"] | null>(null);
  useEffect(() => { if (pilot.data && !t) setT(pilot.data.targets); }, [pilot.data, t]);
  const save = useMutation({
    mutationFn: () => api.patchAutopilot({ targets: t! }),
    onSuccess: (d) => { qc.setQueryData(["autopilot"], d); syncProfile(qc, d.targets); toast("You're all set. Iris starts searching tomorrow morning."); nav("/dashboard", { replace: true }); },
    onError: () => toast.error("Couldn't save. Try again."),
  });
  const pay = t && salaryText(t.currency, t.salaryFloor, t.salaryMax);
  const list = (xs: string[]) => (xs.length > 2 ? `${xs.slice(0, 2).join(", ")} +${xs.length - 2}` : xs.join(", "));

  return (
    <OnboardingFrame step={3} title="What are you looking for?" lead="Iris searches with this every morning and shows you what fits."
      actions={<>
        <Btn variant="ghost" size="md" onClick={() => nav("/dashboard", { replace: true })}>Skip for now</Btn>
        <Btn variant="dark" size="md" disabled={!t?.titles.length || save.isPending} onClick={() => save.mutate()}>{save.isPending && <Spinner />}<TextMorph>{save.isPending ? "Saving" : "Start searching"}</TextMorph>{!save.isPending && <I.ArrowRight />}</Btn>
      </>}>
      {!t ? <div className="grid gap-4"><Shimmer className="h-[38px]" /><Shimmer className="h-[38px]" /><Shimmer className="h-8 w-60" /></div> : (
        <div className="rise-in flex flex-col gap-5">
          <Field label="Job titles">
            <SuggestTags label="Job titles" value={t.titles} onChange={(v) => setT({ ...t, titles: v })} placeholder="Start typing a job title" options={JOB_TITLES} popular={POPULAR_TITLES} />
          </Field>
          <Field label="Locations">
            <SuggestTags label="Locations" value={t.locations} onChange={(v) => setT({ ...t, locations: v })} placeholder="Remote, a country or a city" options={PLACES} popular={POPULAR_PLACES} icon={(v) => <PlaceIcon label={v} />} />
          </Field>
          <Field label="Work arrangement">
            <Toggles value={t.arrangements} onChange={(v) => setT({ ...t, arrangements: v as Arrangement[] })} options={[{ value: "remote", label: "Remote" }, { value: "hybrid", label: "Hybrid" }, { value: "in_office", label: "In office" }]} />
          </Field>
          <Field label="Salary range" optional hint="Yearly. Roles that don't list a salary still show.">
            <SalaryRange currency={t.currency} onCurrency={(c) => setT({ ...t, currency: c })} min={t.salaryFloor} max={t.salaryMax} onChange={(salaryFloor, salaryMax) => setT({ ...t, salaryFloor, salaryMax })} />
          </Field>
          <Note>You can edit all of this later in your Autopilot settings.</Note>
          <AnimatePresence>
            {!!t.titles.length && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease }} className="mt-2">
                <AutopilotStrip icon={<I.Autopilot />}>
                  Every morning Iris will look for <b className="font-medium text-purple-600">{list(t.titles)}</b>
                  {t.locations.length ? <> in <b className="font-medium text-purple-600">{list(t.locations)}</b></> : null}
                  {pay ? <> paying {pay}</> : null}.
                </AutopilotStrip>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </OnboardingFrame>
  );
}
