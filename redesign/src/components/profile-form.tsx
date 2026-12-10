import { Plus, X } from "@/ui/icons";
import type { ReactNode } from "react";
import type { Profile } from "@/lib/api";
import { ARRANGEMENTS, COUNTRIES, countryName, CURRENCIES, ETHNICITIES, GENDERS, PROFICIENCY } from "@/lib/options";
import { Button, Chips, Field, IconButton, Input, Segmented, Select, Skeleton } from "@/ui";

export type Errors = Partial<Record<keyof Profile, string>>;
type P = { v: Profile; set: (patch: Partial<Profile>) => void; e: Errors };

export const EMPTY_PROFILE: Profile = {
  firstName: "", lastName: "", email: "", phone: "", address: "", city: "", state: "", zip: "", countryOfResidence: "",
  isVeteran: false, countriesOfCitizenship: [], gender: "", dateOfBirth: "", salaryMin: null, salaryMax: null, salaryCurrency: "USD",
  ethnicity: "", isOpenToRelocating: null, noticePeriodDays: null, preferredWorkingArrangement: [], languageProficiencies: [],
  linkedinUrl: "", portfolioLink: null,
};

export function normalise(p?: Profile | null): Profile {
  const v = { ...EMPTY_PROFILE, ...(p ?? {}) };
  return { ...v, dateOfBirth: v.dateOfBirth?.slice(0, 10) ?? "", countriesOfCitizenship: v.countriesOfCitizenship ?? [],
    preferredWorkingArrangement: v.preferredWorkingArrangement ?? [], languageProficiencies: v.languageProficiencies ?? [], salaryCurrency: v.salaryCurrency || "USD" };
}

const Grid = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;

export function AboutYou({ v, set, e }: P) {
  return (
    <div className="grid grid-cols-1 gap-4">
      <Grid>
        <Field label="First name" htmlFor="firstName" error={e.firstName}><Input id="firstName" value={v.firstName} onChange={(x) => set({ firstName: x.target.value })} autoComplete="given-name" aria-invalid={!!e.firstName} /></Field>
        <Field label="Last name" htmlFor="lastName" error={e.lastName}><Input id="lastName" value={v.lastName} onChange={(x) => set({ lastName: x.target.value })} autoComplete="family-name" aria-invalid={!!e.lastName} /></Field>
      </Grid>
      <Grid>
        <Field label="Email for applications" htmlFor="email" error={e.email}><Input id="email" type="email" value={v.email} onChange={(x) => set({ email: x.target.value })} autoComplete="email" aria-invalid={!!e.email} /></Field>
        <Field label="Phone" htmlFor="phone" error={e.phone} hint="With country code, e.g. +234…"><Input id="phone" type="tel" value={v.phone} onChange={(x) => set({ phone: x.target.value })} autoComplete="tel" aria-invalid={!!e.phone} /></Field>
      </Grid>
      <Grid>
        <Field label="Date of birth" htmlFor="dob" error={e.dateOfBirth}><Input id="dob" type="date" value={v.dateOfBirth} onChange={(x) => set({ dateOfBirth: x.target.value })} aria-invalid={!!e.dateOfBirth} /></Field>
        <Field label="Gender" htmlFor="gender" error={e.gender}>
          <Select id="gender" value={v.gender} onChange={(x) => set({ gender: x.target.value })} aria-invalid={!!e.gender}>
            <option value="" disabled>Choose…</option>{GENDERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </Select>
        </Field>
      </Grid>
    </div>
  );
}

export function WhereYouAre({ v, set, e }: P) {
  const add = (c: string) => c && !v.countriesOfCitizenship.includes(c) && set({ countriesOfCitizenship: [...v.countriesOfCitizenship, c] });
  return (
    <div className="grid grid-cols-1 gap-4">
      <Field label="Street address" htmlFor="address" error={e.address}><Input id="address" value={v.address} onChange={(x) => set({ address: x.target.value })} autoComplete="street-address" aria-invalid={!!e.address} /></Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="City" htmlFor="city" error={e.city}><Input id="city" value={v.city} onChange={(x) => set({ city: x.target.value })} autoComplete="address-level2" aria-invalid={!!e.city} /></Field>
        <Field label="State or region" htmlFor="state" error={e.state}><Input id="state" value={v.state} onChange={(x) => set({ state: x.target.value })} autoComplete="address-level1" aria-invalid={!!e.state} /></Field>
        <Field label="Postcode" htmlFor="zip" error={e.zip}><Input id="zip" value={v.zip} onChange={(x) => set({ zip: x.target.value })} autoComplete="postal-code" aria-invalid={!!e.zip} /></Field>
      </div>
      <Field label="Country you live in" htmlFor="cor" error={e.countryOfResidence}>
        <Select id="cor" value={v.countryOfResidence} onChange={(x) => set({ countryOfResidence: x.target.value })} aria-invalid={!!e.countryOfResidence}>
          <option value="" disabled>Choose a country…</option>{COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
        </Select>
      </Field>
      <Field label="Citizenship" htmlFor="coc" error={e.countriesOfCitizenship} hint="Add every country you hold a passport for.">
        <div className="flex flex-wrap items-center gap-2">
          {v.countriesOfCitizenship.map((c) => (
            <span key={c} className="inline-flex h-8 items-center gap-1 rounded-full border border-line-2 bg-card pl-3 pr-1 text-[14px]">
              {countryName(c)}
              <button type="button" aria-label={`Remove ${countryName(c)}`} onClick={() => set({ countriesOfCitizenship: v.countriesOfCitizenship.filter((x) => x !== c) })}
                className="grid size-6 place-items-center rounded-full text-ink/40 hover:bg-ink/[0.06] hover:text-ink"><X className="size-3.5" /></button>
            </span>
          ))}
          <div className="min-w-[200px] flex-1">
            <Select id="coc" value="" onChange={(x) => add(x.target.value)} aria-invalid={!!e.countriesOfCitizenship}>
              <option value="">{v.countriesOfCitizenship.length ? "Add another…" : "Choose a country…"}</option>
              {COUNTRIES.filter(([c]) => !v.countriesOfCitizenship.includes(c)).map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </Select>
          </div>
        </div>
      </Field>
      <Field label="Are you a veteran?">
        <Segmented value={v.isVeteran ? "yes" : "no"} onChange={(x) => set({ isVeteran: x === "yes" })} options={[{ value: "no", label: "No" }, { value: "yes", label: "Yes" }]} className="self-start" />
      </Field>
    </div>
  );
}

export function HowYouWork({ v, set, e }: P) {
  const num = (s: string) => (s === "" ? null : Number(s));
  return (
    <div className="grid grid-cols-1 gap-6">
      <Field label="Where you'd like to work" hint="Pick all that suit you.">
        <Chips multiple value={v.preferredWorkingArrangement} onChange={(x) => set({ preferredWorkingArrangement: x })} options={ARRANGEMENTS.map(([value, label]) => ({ value, label }))} />
      </Field>
      <Field label="Open to relocating?">
        <Segmented value={v.isOpenToRelocating === null ? "unset" : v.isOpenToRelocating ? "yes" : "no"}
          onChange={(x) => set({ isOpenToRelocating: x === "unset" ? null : x === "yes" })}
          options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }, { value: "unset", label: "Depends" }]} className="self-start" />
      </Field>
      <Grid>
        <Field label="Notice period" htmlFor="notice" error={e.noticePeriodDays} hint="In days. 0 if you can start now." optional>
          <Input id="notice" inputMode="numeric" value={v.noticePeriodDays ?? ""} onChange={(x) => set({ noticePeriodDays: num(x.target.value.replace(/\D/g, "")) })} />
        </Field>
        <Field label="Currency" htmlFor="cur" optional>
          <Select id="cur" value={v.salaryCurrency} onChange={(x) => set({ salaryCurrency: x.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select>
        </Field>
      </Grid>
      <Grid>
        <Field label="Salary from" htmlFor="smin" optional hint="Yearly."><Input id="smin" inputMode="numeric" value={v.salaryMin ?? ""} onChange={(x) => set({ salaryMin: num(x.target.value.replace(/\D/g, "")) })} /></Field>
        <Field label="Salary to" htmlFor="smax" optional error={e.salaryMax}><Input id="smax" inputMode="numeric" value={v.salaryMax ?? ""} onChange={(x) => set({ salaryMax: num(x.target.value.replace(/\D/g, "")) })} /></Field>
      </Grid>
    </div>
  );
}

export function LanguagesLinks({ v, set, e }: P) {
  const langs = v.languageProficiencies;
  const upd = (i: number, patch: Partial<{ language: string; proficiency: string }>) => set({ languageProficiencies: langs.map((l, k) => (k === i ? { ...l, ...patch } : l)) });
  return (
    <div className="grid grid-cols-1 gap-6">
      <Field label="LinkedIn" htmlFor="li" error={e.linkedinUrl}><Input id="li" type="url" placeholder="https://linkedin.com/in/…" value={v.linkedinUrl} onChange={(x) => set({ linkedinUrl: x.target.value })} aria-invalid={!!e.linkedinUrl} /></Field>
      <Field label="Portfolio or website" htmlFor="pf" error={e.portfolioLink} optional><Input id="pf" type="url" placeholder="https://" value={v.portfolioLink ?? ""} onChange={(x) => set({ portfolioLink: x.target.value || null })} aria-invalid={!!e.portfolioLink} /></Field>
      <Field label="Languages" error={e.languageProficiencies} optional>
        <div className="grid grid-cols-1 gap-2">
          {langs.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
              <Input aria-label="Language" placeholder="Language" value={l.language} onChange={(x) => upd(i, { language: x.target.value })} />
              <Select aria-label="Level" value={l.proficiency} onChange={(x) => upd(i, { proficiency: x.target.value })}>
                <option value="" disabled>Level…</option>{PROFICIENCY.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </Select>
              <IconButton label={`Remove ${l.language || "language"}`} onClick={() => set({ languageProficiencies: langs.filter((_, k) => k !== i) })} className="mt-1"><X /></IconButton>
            </div>
          ))}
          <Button size="sm" variant="quiet" className="justify-self-start" onClick={() => set({ languageProficiencies: [...langs, { language: "", proficiency: "" }] })}><Plus />Add a language</Button>
        </div>
      </Field>
      <Field label="Ethnicity" htmlFor="eth" optional hint="Some forms ask for this for equal-opportunity reporting.">
        <Select id="eth" value={v.ethnicity ?? ""} onChange={(x) => set({ ethnicity: x.target.value })}>
          <option value="">Skip</option>{ETHNICITIES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </Select>
      </Field>
    </div>
  );
}

export const SECTIONS = [
  { id: "about", title: "About you", lead: "The basics every application asks for.", Body: AboutYou, fields: ["firstName", "lastName", "email", "phone", "dateOfBirth", "gender"] },
  { id: "where", title: "Where you are", lead: "Your address and where you're allowed to work.", Body: WhereYouAre, fields: ["address", "city", "state", "zip", "countryOfResidence", "countriesOfCitizenship"] },
  { id: "work", title: "How you work", lead: "So Iris only answers yes to roles that fit.", Body: HowYouWork, fields: ["noticePeriodDays", "salaryMax"] },
  { id: "links", title: "Links and languages", lead: "The last few questions forms like to ask.", Body: LanguagesLinks, fields: ["linkedinUrl", "portfolioLink", "languageProficiencies"] },
] as const;

/** Same rules as iris-client's zod schema, in plain words. */
export function validate(v: Profile, fields: readonly string[]): Errors {
  const e: Errors = {};
  const req = (k: keyof Profile, msg = "Required.") => { if (fields.includes(k) && !String(v[k] ?? "").trim()) e[k] = msg; };
  (["firstName", "lastName", "phone", "address", "city", "state", "zip", "gender", "dateOfBirth"] as const).forEach((k) => req(k));
  req("countryOfResidence", "Choose a country.");
  if (fields.includes("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = "Enter a valid email.";
  if (fields.includes("countriesOfCitizenship") && !v.countriesOfCitizenship.length) e.countriesOfCitizenship = "Add at least one country.";
  if (fields.includes("linkedinUrl") && !(v.linkedinUrl.startsWith("https://") && v.linkedinUrl.includes("linkedin.com/in"))) e.linkedinUrl = "Use your profile link, like https://linkedin.com/in/you";
  if (fields.includes("portfolioLink") && v.portfolioLink && !/^https?:\/\/\S+\.\S+/.test(v.portfolioLink)) e.portfolioLink = "That doesn't look like a link.";
  if (fields.includes("salaryMax") && v.salaryMin != null && v.salaryMax != null && v.salaryMax < v.salaryMin) e.salaryMax = "Should be at least the lower number.";
  if (fields.includes("languageProficiencies") && v.languageProficiencies.some((l) => !l.language.trim() || !l.proficiency)) e.languageProficiencies = "Finish or remove each language.";
  return e;
}

export function ProfileSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5" aria-busy aria-label="Loading profile">
      {[0, 1, 2].map((i) => <div key={i} className="grid grid-cols-1 gap-4 sm:grid-cols-2">{[0, 1].map((k) => <div key={k} className="grid grid-cols-1 gap-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-10 rounded-xl" /></div>)}</div>)}
    </div>
  );
}
