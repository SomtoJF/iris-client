import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isValidPhoneNumber } from "libphonenumber-js";
import { Link } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import { Bulb } from "@/components/redesign/icons";
import { Btn, Shimmer } from "@/components/redesign/ui";
import { usePageTitle } from "@/hooks/page-title";
import {
  getJobApplicationProfile,
  jobApplicationProfileSchema,
  patchJobApplicationProfile,
  type JobApplicationProfileFormValues as Profile,
  type JobApplicationProfileResponse,
} from "@/services/jobApplicationProfile";
import { ApplicationFormPreferences, PROFILE_SECTIONS, type ProfileErrors, type ProfileSectionDef } from "./profile-fields";

const profileKey = ["jobApplicationProfile"] as const;
const nullableFields = ["salaryMin", "salaryMax", "noticePeriodDays", "isOpenToRelocating"] as const;

function normalize(profile: JobApplicationProfileResponse): Profile {
  return {
    ...profile,
    dateOfBirth: profile.dateOfBirth?.slice(0, 10) ?? "",
    countriesOfCitizenship: profile.countriesOfCitizenship ?? [],
    salaryMin: profile.salaryMin ?? null,
    salaryMax: profile.salaryMax ?? null,
    salaryCurrency: profile.salaryCurrency || "USD",
    ethnicity: profile.ethnicity ?? "",
    isOpenToRelocating: profile.isOpenToRelocating ?? null,
    noticePeriodDays: profile.noticePeriodDays ?? null,
    preferredWorkingArrangement: profile.preferredWorkingArrangement ?? [],
    languageProficiencies: profile.languageProficiencies ?? [],
    linkedinUrl: profile.linkedinUrl ?? "",
    portfolioLink: profile.portfolioLink || null,
  };
}

function changedFields(base: Profile, draft: Partial<Profile>): Partial<Profile> {
  return Object.fromEntries(
    (Object.keys(draft) as (keyof Profile)[]).filter(
      (key) => JSON.stringify(draft[key]) !== JSON.stringify(base[key]),
    ).map((key) => [key, draft[key]]),
  );
}

function validateChanges(values: Profile, changes: Partial<Profile>): ProfileErrors {
  const errors: ProfileErrors = {};
  const parsed = jobApplicationProfileSchema.safeParse(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as keyof Profile;
      if (field in changes) errors[field] ??= issue.message;
    }
  }
  if ("dateOfBirth" in changes && !errors.dateOfBirth && !z.iso.date().safeParse(values.dateOfBirth).success) {
    errors.dateOfBirth = "Enter a valid date of birth.";
  }
  if ("phone" in changes && !errors.phone && !isValidPhoneNumber(values.phone)) {
    errors.phone = "Enter a valid phone number with its country code.";
  }
  for (const field of nullableFields) {
    if (changes[field] === null) errors[field] = "This saved value can't be cleared.";
  }
  if ("salaryMin" in changes || "salaryMax" in changes) {
    const { salaryMin, salaryMax } = values;
    if (salaryMin != null && salaryMin < 0) errors.salaryMin = "Enter a non-negative salary.";
    if (salaryMax != null && salaryMax < 0) errors.salaryMax = "Enter a non-negative salary.";
    if (salaryMin != null && salaryMax != null && salaryMax < salaryMin) {
      errors.salaryMax ??= "Enter a salary at least as high as the minimum.";
    }
  }
  return errors;
}

function withHttps(value: string): string {
  const url = value.trim();
  return url && !url.includes("://") ? `https://${url}` : url;
}

function normalizeChanges(changes: Partial<Profile>): Partial<Profile> {
  const next = { ...changes };
  if (next.dateOfBirth) {
    const [year, month, day] = next.dateOfBirth.split("-");
    if (day) next.dateOfBirth = `${year}-${month}-${day.padStart(2, "0")}`;
  }
  if (next.linkedinUrl) next.linkedinUrl = withHttps(next.linkedinUrl).replace(/^http:/i, "https:");
  if (next.portfolioLink) next.portfolioLink = withHttps(next.portfolioLink);
  return next;
}

function ProfileSection({ section, base }: { section: ProfileSectionDef; base: Profile }) {
  const client = useQueryClient();
  const [draft, setDraft] = useState<Partial<Profile>>({});
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [showFormPreferences, setShowFormPreferences] = useState(false);
  const values = { ...base, ...draft };
  const changes = changedFields(base, draft);
  const dirty = Object.keys(changes).length > 0;
  const work = section.id === "work";
  const save = useMutation({
    mutationFn: patchJobApplicationProfile,
    onMutate: () => client.cancelQueries({ queryKey: profileKey }),
    onSuccess: (profile, submitted) => {
      client.setQueryData<JobApplicationProfileResponse>(profileKey, (current) => current ? {
        ...current,
        ...Object.fromEntries((Object.keys(submitted) as (keyof Profile)[]).map((key) => [key, profile[key]])),
      } : profile);
      setDraft({});
      setErrors({});
      toast.success(`${section.title} saved`);
    },
    onError: (error) => toast.error(error.message),
  });

  function submit() {
    const patch = changedFields(base, normalizeChanges(changes));
    const nextErrors = validateChanges({ ...base, ...patch }, patch);
    setErrors(nextErrors);
    if (nextErrors.salaryMin || nextErrors.salaryMax || nextErrors.preferredWorkingArrangement) setShowFormPreferences(true);
    if (Object.keys(nextErrors).length) return;
    if (!Object.keys(patch).length) {
      discard();
      return;
    }
    save.mutate(patch.portfolioLink === null ? { ...patch, portfolioLink: "" } : patch);
  }

  function discard() {
    setDraft({});
    setErrors({});
  }

  function update(patch: Partial<Profile>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  return (
    <section aria-labelledby={`profile-${section.id}`} className="grid gap-x-10 gap-y-5 lg:grid-cols-[240px_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id={`profile-${section.id}`} className="ts-md-bold text-grey-900">{section.title}</h2>
        {!work && <p className="ts-sm text-pretty text-grey-400">{section.lead}</p>}
      </div>
      <form noValidate onSubmit={(event) => { event.preventDefault(); if (dirty) submit(); }}>
        <fieldset disabled={save.isPending} className="flex min-w-0 flex-col gap-5">
          <section.Body v={values} set={update} e={errors} />
          {work && (
            <>
              <div className="ts-sm flex gap-2 rounded-[10px] bg-sky-50 px-3 py-2.5 text-sky-700">
                <Bulb className="mt-0.5 size-4 shrink-0" aria-hidden />
                <p>Set salary ranges and work arrangements for your search in <Link to="/autopilot?tab=preferences" className="underline decoration-sky-400 underline-offset-4">Autopilot settings</Link>.</p>
              </div>
              <details className="ts-sm text-grey-600" open={showFormPreferences} onToggle={(event) => setShowFormPreferences(event.currentTarget.open)}>
                <summary className="cursor-pointer">Application form preferences</summary>
                <div className="mt-4">
                  <ApplicationFormPreferences v={values} set={update} e={errors} />
                </div>
              </details>
            </>
          )}
          {dirty && (
            <div className="flex justify-end gap-2">
              <Btn variant="outline" onClick={discard}>Discard</Btn>
              <Btn type="submit" variant="dark">{save.isPending ? "Saving…" : "Save"}</Btn>
            </div>
          )}
        </fieldset>
      </form>
    </section>
  );
}

export default function ApplicationProfile() {
  usePageTitle("Application Profile");
  const profile = useQuery({ queryKey: profileKey, queryFn: getJobApplicationProfile });

  if (profile.isPending) return <div className="grid gap-4"><Shimmer className="h-8 w-40" /><Shimmer className="h-[38px]" /><Shimmer className="h-[38px]" /><Shimmer className="h-[38px]" /></div>;
  if (!profile.data) return (
    <div className="flex items-center gap-3 ts-sm text-grey-500" role="alert">
      Couldn't load your application profile.
      <Btn variant="outline" disabled={profile.isFetching} onClick={() => void profile.refetch()}>Try again</Btn>
    </div>
  );

  const base = normalize(profile.data);
  return <div className="flex flex-col gap-8 [&>section+section]:border-t [&>section+section]:border-grey-50 [&>section+section]:pt-8">{PROFILE_SECTIONS.map((section) => <ProfileSection key={section.id} section={section} base={base} />)}</div>;
}
