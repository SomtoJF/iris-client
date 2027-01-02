import { useState, type ReactNode } from "react";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { RadioGroup } from "radix-ui";
import { CircleFlag } from "react-circle-flags";
import { countries } from "country-data-list";
import {
  CURRENCY_CODES, LANGUAGE_PROFICIENCY_OPTIONS,
  type JobApplicationProfileFormValues as Profile,
} from "@/services/jobApplicationProfile";
import { Btn, IconBtn } from "@/components/redesign/ui";
import { Field, FormSelect, Input, Toggles } from "@/components/redesign/form";
import * as I from "@/components/redesign/icons";
import { SearchableSelect } from "@/components/redesign/searchable-select";
import { CountryDropdown } from "@/components/ui/country-dropdown";
import { PhoneInput } from "@/components/ui/phone-input";
import { SuggestionTagField } from "@/pages/autopilot/suggestion-tags";
import { suggest } from "@/pages/autopilot/suggestions";
import { LANGUAGES } from "./languages";

export type ProfileErrors = Partial<Record<keyof Profile, string>>;
type P = { v: Profile; set: (patch: Partial<Profile>) => void; e: ProfileErrors };

const COUNTRIES = countries.all
  .filter((country) => country.status !== "deleted" && country.ioc !== "PRK" && country.alpha3)
  .sort((a, b) => a.name.localeCompare(b.name));
const GENDERS = [
  ["female", "Female"], ["male", "Male"], ["non_binary", "Non-binary"], ["prefer_not_to_say", "Prefer not to say"],
] as const;
const ETHNICITIES = [
  ["hispanic", "Hispanic"], ["latino", "Latino"], ["white", "White"], ["black", "Black"], ["asian", "Asian"],
  ["native_hawaiian_pacific_islander", "Native Hawaiian or Other Pacific Islander"],
  ["american_indian_alaska_native", "American Indian or Alaska Native"], ["two_or_more_races", "Two or More Races"],
  ["prefer_not_to_say", "Prefer not to say"],
] as const;
const UNSPECIFIED_ETHNICITY = "__unspecified__";
const CURRENCIES = CURRENCY_CODES.map((code) => [code, code] as const);
const ARRANGEMENTS = [["remote", "Remote"], ["hybrid", "Hybrid"], ["in_office", "In office"]] as const;
const PROFICIENCY = LANGUAGE_PROFICIENCY_OPTIONS.map(({ value, label }) => [value, label] as const);

function optionsWithCurrent(options: readonly (readonly [string, string])[], value?: string) {
  return value && !options.some(([key]) => key === value) ? [...options, [value, value] as const] : options;
}

const countryNames = COUNTRIES.map(({ name }) => name);
const countriesByCode = new Map(COUNTRIES.map((country) => [country.alpha3, country]));
const countriesByName = new Map(COUNTRIES.map((country) => [country.name, country]));
const monthFormat = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });
const months = Array.from({ length: 12 }, (_, index) => [
  String(index + 1).padStart(2, "0"),
  monthFormat.format(new Date(Date.UTC(2000, index))),
] as const);

const Two = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;
const numberOrNull = (value: string) => value === "" ? null : Number(value);

function ProfileDateInput({ value, onChange, invalid }: {
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
}) {
  const [year = "", month = "", day = ""] = value.split("-");
  const update = (y: string, m: string, d: string) => onChange(y || m || d ? `${y}-${m}-${d}` : "");

  return (
    <div role="group" aria-label="Date of birth" className="grid grid-cols-[minmax(44px,0.7fr)_minmax(64px,1fr)_minmax(54px,0.9fr)] gap-2">
      <Input id="dob" aria-label="Day" aria-invalid={invalid} value={day}
        inputMode="numeric" autoComplete="bday-day" placeholder="Day" className="px-2 sm:px-3"
        onChange={(event) => update(year, month, event.target.value.replace(/\D/g, "").slice(0, 2))} />
      <FormSelect aria-label="Month" aria-invalid={invalid} value={month} options={months}
        onValueChange={(next) => update(year, next, day)} placeholder="Month" />
      <Input aria-label="Year" aria-invalid={invalid} value={year}
        inputMode="numeric" autoComplete="bday-year" placeholder="Year" className="px-2 sm:px-3"
        onChange={(event) => update(event.target.value.replace(/\D/g, "").slice(0, 4), month, day)} />
    </div>
  );
}

function AnswerChips({ label, value, onChange, includeDepends, invalid }: {
  label: string;
  value: boolean | null;
  onChange: (value: boolean | null) => void;
  includeDepends?: boolean;
  invalid?: boolean;
}) {
  const options = includeDepends ? [["yes", "Yes"], ["no", "No"], ["depends", "Depends"]] : [["no", "No"], ["yes", "Yes"]];
  return (
    <RadioGroup.Root aria-label={label} aria-invalid={invalid} className="flex flex-wrap gap-2"
      value={value === null ? "depends" : value ? "yes" : "no"}
      onValueChange={(answer) => onChange(answer === "depends" ? null : answer === "yes")}>
      {options.map(([key, text]) => (
        <RadioGroup.Item key={key} value={key}
          className="ts-sm h-8 rounded-[10px] bg-grey-50 px-2.5 text-grey-600 transition-colors hover:bg-grey-100 focus-visible:outline-2 focus-visible:outline-purple-400 data-[state=checked]:bg-purple-400 data-[state=checked]:text-white">
          {text}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

function AboutYou({ v, set, e }: P) {
  return (
    <div className="flex flex-col gap-4">
      <Two>
        <Field label="First name" htmlFor="firstName" error={e.firstName}><Input id="firstName" value={v.firstName} onChange={(x) => set({ firstName: x.target.value })} autoComplete="given-name" aria-invalid={!!e.firstName} /></Field>
        <Field label="Last name" htmlFor="lastName" error={e.lastName}><Input id="lastName" value={v.lastName} onChange={(x) => set({ lastName: x.target.value })} autoComplete="family-name" aria-invalid={!!e.lastName} /></Field>
      </Two>
      <Two>
        <Field label="Email for applications" htmlFor="email" error={e.email}><Input id="email" type="email" value={v.email} onChange={(x) => set({ email: x.target.value })} autoComplete="email" aria-invalid={!!e.email} /></Field>
        <Field label="Phone" htmlFor="phone" error={e.phone}>
          <PhoneInput id="phone" value={v.phone} defaultCountry={parsePhoneNumberFromString(v.phone)?.country}
            onChange={(event) => set({ phone: event.target.value })} aria-invalid={!!e.phone}
            className="ts-sm h-[38px] min-w-0 rounded-[10px] border-grey-100 bg-white px-2 text-grey-900 shadow-none has-[input:focus]:ring-purple-300" />
        </Field>
      </Two>
      <Two>
        <Field label="Date of birth" htmlFor="dob" error={e.dateOfBirth}>
          <ProfileDateInput value={v.dateOfBirth} onChange={(dateOfBirth) => set({ dateOfBirth })} invalid={!!e.dateOfBirth} />
        </Field>
        <Field label="Gender" htmlFor="gender" error={e.gender}>
          <FormSelect id="gender" value={v.gender} onValueChange={(gender) => set({ gender })}
            options={optionsWithCurrent(GENDERS, v.gender)} placeholder="Choose…" aria-invalid={!!e.gender} />
        </Field>
      </Two>
    </div>
  );
}

function CountryFlag({ code }: { code: string }) {
  const country = countriesByCode.get(code);
  return country ? <CircleFlag countryCode={country.alpha2.toLowerCase()} className="size-4 shrink-0" aria-hidden /> : null;
}

function Citizenships({ value, residence, onChange, error }: {
  value: string[];
  residence: string;
  onChange: (value: string[]) => void;
  error?: string;
}) {
  const [text, setText] = useState("");
  const names = text.trim() ? suggest(text, countryNames).map(({ value }) => value) : countryNames;
  const selected = new Set(value);
  const choices = names.flatMap((name) => {
    const country = countriesByName.get(name);
    if (!country) return [];
    return [{
      key: country.alpha3,
      selected: selected.has(country.alpha3),
      content: <><CountryFlag code={country.alpha3} /><span>{name}</span></>,
    }];
  });
  if (!text.trim()) choices.sort((a, b) => Number(b.key === residence) - Number(a.key === residence));

  function remove(code: string) {
    onChange(value.filter((item) => item !== code));
  }

  function pick(code: string) {
    if (selected.has(code)) remove(code);
    else onChange([...value, code]);
    setText("");
  }

  return (
    <Field label="Citizenship" htmlFor="coc" error={error} hint="Add every country you hold a passport for.">
      <SuggestionTagField id="coc" label="Citizenship" text={text} placeholder="Choose a country" invalid={!!error}
        heading="Countries" tags={value.map((code) => ({ key: code, label: countriesByCode.get(code)?.name ?? code, icon: <CountryFlag code={code} /> }))}
        options={choices} onInput={setText} onRemove={remove} onPick={pick} onEnter={() => {
          const exact = COUNTRIES.find(({ name }) => name.toLowerCase() === text.trim().toLowerCase());
          if (exact) pick(exact.alpha3);
        }} />
    </Field>
  );
}

function WhereYouAre({ v, set, e }: P) {
  return (
    <div className="flex flex-col gap-4">
      <Field label="Street address" htmlFor="address" error={e.address}><Input id="address" value={v.address} onChange={(x) => set({ address: x.target.value })} autoComplete="street-address" aria-invalid={!!e.address} /></Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="City" htmlFor="city" error={e.city}><Input id="city" value={v.city} onChange={(x) => set({ city: x.target.value })} autoComplete="address-level2" aria-invalid={!!e.city} /></Field>
        <Field label="State or region" htmlFor="state" error={e.state}><Input id="state" value={v.state} onChange={(x) => set({ state: x.target.value })} autoComplete="address-level1" aria-invalid={!!e.state} /></Field>
        <Field label="Postcode" htmlFor="zip" error={e.zip}><Input id="zip" value={v.zip} onChange={(x) => set({ zip: x.target.value })} autoComplete="postal-code" aria-invalid={!!e.zip} /></Field>
      </div>
      <Field label="Country you live in" htmlFor="cor" error={e.countryOfResidence}>
        <CountryDropdown id="cor" aria-invalid={!!e.countryOfResidence} defaultValue={v.countryOfResidence}
          options={COUNTRIES} placeholder={v.countryOfResidence || "Choose a country…"}
          onChange={(country) => set({ countryOfResidence: country.alpha3 })}
          className="ts-sm h-[38px] rounded-[10px] border-grey-100 bg-white text-grey-900 focus:ring-purple-50 aria-invalid:border-red-300"
          popoverClassName="iris-redesign w-(--radix-popover-trigger-width) max-w-(--radix-popover-content-available-width) rounded-[12px] border-grey-100" />
      </Field>
      <Citizenships value={v.countriesOfCitizenship} residence={v.countryOfResidence}
        onChange={(countriesOfCitizenship) => set({ countriesOfCitizenship })} error={e.countriesOfCitizenship} />
      <Field label="Are you a veteran?">
        <AnswerChips label="Are you a veteran?" value={v.isVeteran} onChange={(answer) => set({ isVeteran: answer === true })} />
      </Field>
    </div>
  );
}

export function ApplicationFormPreferences({ v, set, e }: P) {
  return (
    <div className="flex flex-col gap-5">
      <Field label="Where you'd like to work" hint="Pick all that suit you.">
        <Toggles value={v.preferredWorkingArrangement} onChange={(x) => set({ preferredWorkingArrangement: x })} options={ARRANGEMENTS.map(([value, label]) => ({ value, label }))} />
      </Field>
      <Field label="Currency" htmlFor="cur" optional>
        <FormSelect id="cur" value={v.salaryCurrency ?? ""} onValueChange={(salaryCurrency) => set({ salaryCurrency })}
          options={optionsWithCurrent(CURRENCIES, v.salaryCurrency)} placeholder="Choose a currency…" />
      </Field>
      <Two>
        <Field label="Salary from" htmlFor="smin" optional hint="Yearly." error={e.salaryMin}><Input id="smin" type="number" min={0} step="any" value={v.salaryMin ?? ""} onChange={(x) => set({ salaryMin: numberOrNull(x.target.value) })} aria-invalid={!!e.salaryMin} /></Field>
        <Field label="Salary to" htmlFor="smax" optional error={e.salaryMax}><Input id="smax" type="number" min={0} step="any" value={v.salaryMax ?? ""} onChange={(x) => set({ salaryMax: numberOrNull(x.target.value) })} aria-invalid={!!e.salaryMax} /></Field>
      </Two>
    </div>
  );
}

function languageOptions(current: string, selected: string[]) {
  const taken = new Set(selected.map((language) => language.toLowerCase()));
  return [...new Set([...(current ? [current] : []), ...LANGUAGES])]
    .filter((language) => language === current || !taken.has(language.toLowerCase()))
    .sort((a, b) => a.localeCompare(b))
    .map((language) => ({ value: language, label: language }));
}

function WorkLinks({ v, set, e }: P) {
  const langs = v.languageProficiencies;
  const upd = (i: number, patch: Partial<{ language: string; proficiency: string }>) => set({ languageProficiencies: langs.map((l, k) => (k === i ? { ...l, ...patch } : l)) });
  return (
    <div className="flex flex-col gap-5">
      <Field label="Open to relocating?" error={e.isOpenToRelocating}>
        <AnswerChips label="Open to relocating?" value={v.isOpenToRelocating} includeDepends invalid={!!e.isOpenToRelocating}
          onChange={(isOpenToRelocating) => set({ isOpenToRelocating })} />
      </Field>
      <Field label="Notice period" htmlFor="notice" error={e.noticePeriodDays} hint="In days. 0 if you can start now." optional className="sm:max-w-[calc(50%-8px)]">
        <Input id="notice" inputMode="numeric" value={v.noticePeriodDays ?? ""} onChange={(x) => set({ noticePeriodDays: numberOrNull(x.target.value.replace(/\D/g, "")) })} aria-invalid={!!e.noticePeriodDays} />
      </Field>
      <Field label="LinkedIn" htmlFor="li" error={e.linkedinUrl}><Input id="li" inputMode="url" placeholder="linkedin.com/in/…" value={v.linkedinUrl} onChange={(x) => set({ linkedinUrl: x.target.value })} aria-invalid={!!e.linkedinUrl} /></Field>
      <Field label="Portfolio or website" htmlFor="pf" error={e.portfolioLink} optional><Input id="pf" inputMode="url" placeholder="yoursite.com" value={v.portfolioLink ?? ""} onChange={(x) => set({ portfolioLink: x.target.value || null })} aria-invalid={!!e.portfolioLink} /></Field>
      <Field label="Languages" error={e.languageProficiencies} optional>
        <div className="flex flex-col gap-2">
          {langs.map((l, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2">
              <SearchableSelect id={`language-${i}`} label={`Language ${i + 1}`} placeholder="Language" search="Search languages…" value={l.language}
                onChange={(language) => upd(i, { language })} invalid={!!e.languageProficiencies && !l.language}
                options={languageOptions(l.language, langs.map(({ language }) => language))} />
              <FormSelect aria-label={`Level ${i + 1}`} value={l.proficiency} onValueChange={(proficiency) => upd(i, { proficiency })}
                options={optionsWithCurrent(PROFICIENCY, l.proficiency)} placeholder="Level" aria-invalid={!!e.languageProficiencies && !l.proficiency} />
              <IconBtn label={`Remove ${l.language || "language"}`} onClick={() => set({ languageProficiencies: langs.filter((_, k) => k !== i) })}><I.Close /></IconBtn>
            </div>
          ))}
          <Btn variant="outline" className="self-start" onClick={() => set({ languageProficiencies: [...langs, { language: "", proficiency: "" }] })}><I.Add />Add a language</Btn>
        </div>
      </Field>
      <Field label="Ethnicity" htmlFor="eth" optional hint="Some forms ask for this for equal-opportunity reporting.">
        <FormSelect id="eth" value={v.ethnicity || UNSPECIFIED_ETHNICITY}
          onValueChange={(value) => set({ ethnicity: value === UNSPECIFIED_ETHNICITY ? "" : value })}
          options={optionsWithCurrent([[UNSPECIFIED_ETHNICITY, "Not specified"], ...ETHNICITIES], v.ethnicity)} />
      </Field>
    </div>
  );
}

export const PROFILE_SECTIONS = [
  { id: "about", title: "About you", lead: "The basics every application asks for.", Body: AboutYou },
  { id: "where", title: "Where you are", lead: "Your address and where you're allowed to work.", Body: WhereYouAre },
  { id: "work", title: "Work and links", lead: "The last few questions forms like to ask.", Body: WorkLinks },
] as const;
export type ProfileSectionDef = (typeof PROFILE_SECTIONS)[number];
