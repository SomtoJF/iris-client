import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, CheckFill, Loading } from "@/components/redesign/icons";
import { Btn } from "@/components/redesign/ui";
import { usePageTitle } from "@/hooks/page-title";
import { cn } from "@/lib/utils";
import { queryKeys } from "@/querykeyfactory";
import { ApiError } from "@/services/api";
import { getCurrentUser } from "@/services/auth";
import {
  getJobApplicationProfile,
  jobApplicationProfileSchema,
  upsertJobApplicationProfile,
  type JobApplicationProfileFormValues,
} from "@/services/jobApplicationProfile";
import { OnboardingFrame, OnboardingLoading } from "../onboarding-layout";
import { AboutYou, HowYouWork, LinksAndLanguages, WhereYouAre, type ProfileErrors } from "./profile-fields";

type Values = JobApplicationProfileFormValues;
type FieldName = keyof Values;

const FORM_ID = "application-onboarding-profile";
const profileKey = ["jobApplicationProfile", "onboarding"] as const;
const frame = {
  step: "Profile",
  title: "Your application profile",
  lead: "Answer once. Iris uses this for every form, so you never type it again.",
} as const;

const defaultFormValues: JobApplicationProfileFormValues = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  zip: "",
  countryOfResidence: "",
  isVeteran: false,
  countriesOfCitizenship: [],
  gender: "",
  dateOfBirth: "",
  salaryMin: null,
  salaryMax: null,
  salaryCurrency: "USD",
  ethnicity: "",
  isOpenToRelocating: null,
  noticePeriodDays: null,
  preferredWorkingArrangement: [],
  languageProficiencies: [],
  linkedinUrl: "",
  portfolioLink: null,
};

const PROFILE_SECTIONS = [
  { title: "About you", lead: "The basics every application asks for.", Component: AboutYou,
    fields: ["firstName", "lastName", "email", "phone", "dateOfBirth", "gender"] },
  { title: "Where you are", lead: "Your address and where you’re allowed to work.", Component: WhereYouAre,
    fields: ["address", "city", "state", "zip", "countryOfResidence", "countriesOfCitizenship", "isVeteran"] },
  { title: "How you work", lead: "So Iris only says yes to roles that fit.", Component: HowYouWork,
    fields: ["preferredWorkingArrangement", "isOpenToRelocating", "noticePeriodDays", "salaryCurrency", "salaryMin", "salaryMax"] },
  { title: "Links and languages", lead: "The last few questions forms like to ask.", Component: LinksAndLanguages,
    fields: ["linkedinUrl", "portfolioLink", "languageProficiencies", "ethnicity"] },
] satisfies { title: string; lead: string; Component: typeof AboutYou; fields: FieldName[] }[];

async function loadProfile(): Promise<Values> {
  try {
    const profile = await getJobApplicationProfile();
    return {
      ...defaultFormValues,
      ...profile,
      dateOfBirth: profile.dateOfBirth?.slice(0, 10) ?? "",
      countriesOfCitizenship: profile.countriesOfCitizenship ?? [],
      salaryMin: profile.salaryMin ?? null,
      salaryMax: profile.salaryMax ?? null,
      salaryCurrency: profile.salaryCurrency || "USD",
      ethnicity: profile.ethnicity ?? "",
      isOpenToRelocating: profile.isOpenToRelocating ?? null,
      noticePeriodDays: profile.noticePeriodDays ?? null,
      portfolioLink: profile.portfolioLink || null,
      preferredWorkingArrangement: profile.preferredWorkingArrangement ?? [],
      languageProficiencies: profile.languageProficiencies ?? [],
      linkedinUrl: profile.linkedinUrl ?? "",
    };
  } catch (error) {
    if (error instanceof ApiError && error.message === "Failed to find job application profile") {
      return defaultFormValues;
    }
    throw error;
  }
}

function onboardingErrors(values: Values): ProfileErrors {
  const errors: ProfileErrors = {};
  if (values.isOpenToRelocating === null) errors.isOpenToRelocating = "Please select yes or no";
  if (values.noticePeriodDays === null) errors.noticePeriodDays = "Notice period is required";
  if (!values.preferredWorkingArrangement.length) errors.preferredWorkingArrangement = "Select at least one option";
  if (!values.languageProficiencies.length) errors.languageProficiencies = "Add at least one language";
  if (!values.linkedinUrl.trim()) errors.linkedinUrl = "LinkedIn URL is required";
  for (const field of ["salaryMin", "salaryMax"] as const) {
    const salary = values[field];
    if (salary != null && (!Number.isInteger(salary) || salary < 0)) {
      errors[field] = "Enter a whole amount of 0 or more";
    }
  }
  return errors;
}

function validateProfile(values: Values) {
  const parsed = jobApplicationProfileSchema.safeParse(values);
  const errors = onboardingErrors(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as FieldName;
      errors[field] ??= issue.message;
    }
  }
  return { parsed, errors };
}

function ProfileSteps({ step, disabled, onChange }: {
  step: number;
  disabled: boolean;
  onChange: (index: number) => void;
}) {
  return (
    <nav aria-label="Profile sections" className="mb-6">
      <ol className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
        {PROFILE_SECTIONS.map(({ title }, index) => (
          <li key={title}>
            <button type="button" disabled={disabled || index > step} aria-current={index === step ? "step" : undefined}
              onClick={() => onChange(index)}
              className={cn("ts-xs flex min-h-8 w-full items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-left focus-visible:outline-2 focus-visible:outline-purple-400",
                index === step ? "bg-purple-50 text-purple-600" : "text-grey-500 enabled:hover:bg-grey-50 disabled:text-grey-400")}>
              {index < step && <CheckFill aria-hidden className="size-3.5 shrink-0 text-purple-400" />}
              <span>{index + 1} {title}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function ProfileWizard({ initialValues }: { initialValues: Values }) {
  const [values, setValues] = useState(initialValues);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const focusTarget = useRef<FieldName | "section" | null>(null);
  const [saving, setSaving] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const client = useQueryClient();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const section = PROFILE_SECTIONS[step];
  const last = step === PROFILE_SECTIONS.length - 1;

  useLayoutEffect(() => {
    if (!focusTarget.current) return;
    if (focusTarget.current === "section") {
      form.current?.querySelector<HTMLElement>("legend")?.focus({ preventScroll: true });
      focusTarget.current = null;
      return;
    }
    const field = form.current?.querySelector(`[data-field="${focusTarget.current}"]`);
    const invalid = field?.querySelector<HTMLElement>('[aria-invalid="true"]:is(input,button,select)');
    const control = invalid ?? field?.querySelector<HTMLElement>('input, button, select');
    control?.focus();
    focusTarget.current = null;
  }, [errors, step]);

  function set<K extends FieldName>(name: K, value: Values[K]) {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  }

  function goTo(index: number) {
    focusTarget.current = "section";
    setStep(index);
    setErrors({});
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  async function save(data: Values) {
    setSaving(true);
    try {
      await upsertJobApplicationProfile(data);
      await client.invalidateQueries({ queryKey: ["jobApplicationProfile"], refetchType: "none" });
      await client.fetchQuery({ queryKey: queryKeys.user.current, queryFn: getCurrentUser });
      toast.success("Profile saved successfully");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save profile");
      setSaving(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const validation = validateProfile(values);
    const currentError = section.fields.find((field) => validation.errors[field]);
    const invalidSection = currentError ? step : last
      ? PROFILE_SECTIONS.findIndex(({ fields }) => fields.some((field) => validation.errors[field]))
      : -1;
    if (invalidSection >= 0) {
      setStep(invalidSection);
      setErrors(validation.errors);
      focusTarget.current = PROFILE_SECTIONS[invalidSection].fields.find((field) => validation.errors[field]) ?? null;
      return;
    }
    if (!last) {
      goTo(step + 1);
      return;
    }
    if (validation.parsed.success) void save(validation.parsed.data);
  }

  return (
    <OnboardingFrame {...frame} actions={
      <>
        <Btn variant="outline" size="md" disabled={saving}
          onClick={() => step > 0 ? goTo(step - 1) : navigate("/onboarding/resume")}><ArrowLeft />Back</Btn>
        <Btn type="submit" form={FORM_ID} variant="dark" size="md" disabled={saving} aria-busy={saving}>
          {saving && <Loading aria-hidden className="motion-safe:animate-spin" />}
          {saving ? "Saving" : last ? "Finish setup" : "Continue"}
          {!saving && <ArrowRight aria-hidden />}
        </Btn>
      </>
    }>
      <ProfileSteps step={step} disabled={saving} onChange={goTo} />
      <form id={FORM_ID} ref={form} onSubmit={submit} noValidate>
        <motion.fieldset key={section.title} disabled={saving} initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.25 }} className="min-w-0">
          <legend tabIndex={-1} className="ts-lg text-grey-900">{section.title}</legend>
          <p className="ts-sm mb-4 mt-1 font-normal text-grey-500">{section.lead}</p>
          <section.Component values={values} errors={errors} set={set} />
        </motion.fieldset>
      </form>
    </OnboardingFrame>
  );
}

export default function ApplicationOnboardingPage() {
  usePageTitle("Application Profile");
  const profile = useQuery({ queryKey: profileKey, queryFn: loadProfile });

  if (profile.data) return <ProfileWizard initialValues={profile.data} />;
  return (
    <OnboardingFrame {...frame}>
      {profile.isPending ? <OnboardingLoading label="Loading profile" /> : (
        <div className="flex items-center justify-between gap-3">
          <p role="alert" className="ts-sm text-red-600">{profile.error?.message || "Couldn’t load your profile."}</p>
          <Btn variant="outline" onClick={() => void profile.refetch()}>Retry</Btn>
        </div>
      )}
    </OnboardingFrame>
  );
}
