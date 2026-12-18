import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Section } from "@/components/redesign/form";
import { Btn, Shimmer } from "@/components/redesign/ui";
import { usePageTitle } from "@/hooks/page-title";
import {
  getJobApplicationProfile,
  jobApplicationProfileSchema,
  patchJobApplicationProfile,
  type JobApplicationProfileFormValues as Profile,
  type JobApplicationProfileResponse,
} from "@/services/jobApplicationProfile";
import { PROFILE_SECTIONS, type ProfileErrors, type ProfileSectionDef } from "./profile-fields";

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

function ProfileSection({ section, base }: { section: ProfileSectionDef; base: Profile }) {
  const client = useQueryClient();
  const [draft, setDraft] = useState<Partial<Profile>>({});
  const [errors, setErrors] = useState<ProfileErrors>({});
  const values = { ...base, ...draft };
  const changes = changedFields(base, draft);
  const dirty = Object.keys(changes).length > 0;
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
    const nextErrors = validateChanges(values, changes);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    save.mutate(changes.portfolioLink === null ? { ...changes, portfolioLink: "" } : changes);
  }

  function discard() {
    setDraft({});
    setErrors({});
  }

  return (
    <Section title={section.title} lead={section.lead}>
      <form noValidate onSubmit={(event) => { event.preventDefault(); if (dirty) submit(); }}>
        <fieldset disabled={save.isPending} className="flex min-w-0 flex-col gap-5">
          <section.Body v={values} set={(patch) => setDraft((current) => ({ ...current, ...patch }))} e={errors} />
          <div className="flex h-8 justify-end gap-2">
            {dirty && <>
              <Btn variant="outline" onClick={discard}>Discard</Btn>
              <Btn type="submit" variant="dark">{save.isPending ? "Saving…" : "Save"}</Btn>
            </>}
          </div>
        </fieldset>
      </form>
    </Section>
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
  return <div className="flex flex-col gap-10">{PROFILE_SECTIONS.map((section) => <ProfileSection key={section.id} section={section} base={base} />)}</div>;
}
