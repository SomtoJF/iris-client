import { useState, type ComponentProps, type ReactNode } from "react";
import { CircleFlag } from "react-circle-flags";
import { countries } from "country-data-list";
import { Alert, CheckFill, Close, Down } from "@/components/redesign/icons";
import { FormSelect, Input, Toggles } from "@/components/redesign/form";
import { Btn } from "@/components/redesign/ui";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { CountryDropdown, type Country } from "@/components/ui/country-dropdown";
import { PhoneInput } from "@/components/ui/phone-input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import {
  CURRENCY_CODES,
  LANGUAGE_PROFICIENCY_OPTIONS,
  WORKING_ARRANGEMENT_OPTIONS,
  type JobApplicationProfileFormValues,
} from "@/services/jobApplicationProfile";

type Values = JobApplicationProfileFormValues;
type FieldName = keyof Values;
export type ProfileErrors = Partial<Record<FieldName, string>>;

const GENDER_OPTIONS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "non_binary", label: "Non-binary" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

const ETHNICITY_OPTIONS = [
  { value: "hispanic", label: "Hispanic" },
  { value: "latino", label: "Latino" },
  { value: "white", label: "White" },
  { value: "black", label: "Black" },
  { value: "asian", label: "Asian" },
  {
    value: "native_hawaiian_pacific_islander",
    label: "Native Hawaiian or Other Pacific Islander",
  },
  {
    value: "american_indian_alaska_native",
    label: "American Indian or Alaska Native",
  },
  { value: "two_or_more_races", label: "Two or More Races" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

const countryList = countries.all.filter(
  (c: Country) => c.emoji && c.status !== "deleted" && c.ioc !== "PRK",
);

function getCountryByAlpha3(alpha3: string): Country | undefined {
  return countryList.find((c: Country) => c.alpha3 === alpha3);
}

type SectionProps = {
  values: Values;
  errors: ProfileErrors;
  set: <K extends FieldName>(name: K, value: Values[K]) => void;
};

const countryTrigger = "ts-sm h-[38px] rounded-[10px] border-grey-100 bg-white text-grey-900 hover:border-grey-200 focus:ring-3 focus:ring-purple-50 aria-invalid:border-red-300";
const countryPopover = "iris-redesign w-(--radix-popper-anchor-width) max-w-(--radix-popover-content-available-width) rounded-[10px] border-grey-100 bg-white";

function ProfileField({ name, label, error, optional, hint, children }: {
  name: FieldName;
  label: string;
  error?: string;
  optional?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div data-field={name} className="flex min-w-0 flex-col gap-1.5">
      <label id={`${name}-label`} htmlFor={name} className="ts-sm flex items-baseline gap-1.5 text-grey-900">
        {label}{optional && <span className="ts-xs text-grey-400">Optional</span>}
      </label>
      {children}
      {error
        ? <p id={`${name}-description`} role="alert" className="ts-xs flex items-center gap-1 text-red-600"><Alert aria-hidden className="size-3.5 shrink-0" />{error}</p>
        : hint && <p id={`${name}-description`} className="ts-xs text-grey-400">{hint}</p>}
    </div>
  );
}

function fieldAttrs(name: FieldName, error?: string, hint?: string) {
  return {
    id: name,
    "aria-invalid": Boolean(error),
    "aria-describedby": error || hint ? `${name}-description` : undefined,
  };
}

function ProfileInput({ name, label, error, optional, hint, ...props }: ComponentProps<typeof Input> & {
  name: FieldName;
  label: string;
  error?: string;
  optional?: boolean;
  hint?: string;
}) {
  return (
    <ProfileField name={name} label={label} error={error} optional={optional} hint={hint}>
      <Input {...props} {...fieldAttrs(name, error, hint)} />
    </ProfileField>
  );
}

function ProfileSelect({ name, label, error, optional, options, value, onChange, placeholder }: {
  name: FieldName;
  label: string;
  error?: string;
  optional?: boolean;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <ProfileField name={name} label={label} error={error} optional={optional}>
      <FormSelect {...fieldAttrs(name, error)} value={value} onValueChange={onChange}
        options={options.map(({ value: key, label: text }) => [key, text])} placeholder={placeholder} />
    </ProfileField>
  );
}

function SearchableSelect({ id, label, value, onChange, options, placeholder, search, invalid, describedBy }: {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string; description?: string }[];
  placeholder: string;
  search: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((option) => option.value === value)?.label;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Btn id={id} variant="outline" size="md" aria-label={label} aria-invalid={invalid} aria-describedby={describedBy}
          className={cn("w-full min-w-0 justify-between px-3 focus-visible:outline-purple-400 aria-invalid:border-red-300", !selectedLabel && "text-grey-400")}>
          <span className="truncate">{selectedLabel ?? (value || placeholder)}</span><Down aria-hidden />
        </Btn>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={10}
        className="iris-redesign w-(--radix-popover-trigger-width) min-w-[200px] max-w-(--radix-popover-content-available-width) rounded-[10px] border-grey-100 p-0">
        <Command>
          <CommandInput placeholder={search} />
          <CommandList>
            <CommandEmpty>No matches.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem key={option.value} value={option.value} keywords={[option.label, option.description ?? ""]}
                  onSelect={() => { onChange(option.value); setOpen(false); }}>
                  <span className="min-w-0 flex-1">
                    <span className="block">{option.label}</span>
                    {option.description && <span className="ts-xs block text-grey-500">{option.description}</span>}
                  </span>
                  {value === option.value && <CheckFill aria-hidden className="size-4 shrink-0" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function AboutYou({ values, errors, set }: SectionProps) {
  const phoneHint = "With country code, like +234…";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <ProfileInput name="firstName" label="First name" autoComplete="given-name" value={values.firstName}
        onChange={(event) => set("firstName", event.target.value)} error={errors.firstName} />
      <ProfileInput name="lastName" label="Last name" autoComplete="family-name" value={values.lastName}
        onChange={(event) => set("lastName", event.target.value)} error={errors.lastName} />
      <ProfileInput name="email" label="Email for applications" type="email" autoComplete="email" value={values.email}
        onChange={(event) => set("email", event.target.value)} error={errors.email} />
      <ProfileField name="phone" label="Phone" hint={phoneHint} error={errors.phone}>
        <PhoneInput {...fieldAttrs("phone", errors.phone, phoneHint)} value={values.phone} autoComplete="tel"
          onChange={(event) => set("phone", event.target.value)}
          className="ts-sm h-[38px] rounded-[10px] border-grey-100 bg-white text-grey-900 focus-visible:ring-purple-50" />
      </ProfileField>
      <ProfileInput name="dateOfBirth" label="Date of birth" type="date" value={values.dateOfBirth}
        onChange={(event) => set("dateOfBirth", event.target.value)} error={errors.dateOfBirth} />
      <ProfileSelect name="gender" label="Gender" value={values.gender} options={GENDER_OPTIONS} placeholder="Select gender"
        onChange={(value) => set("gender", value)} error={errors.gender} />
    </div>
  );
}

function CitizenshipField({ values, errors, set }: SectionProps) {
  const selected = values.countriesOfCitizenship;
  const hint = "Add every country you hold a passport for.";
  return (
    <ProfileField name="countriesOfCitizenship" label="Citizenship" hint={hint} error={errors.countriesOfCitizenship}>
      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {selected.map((code) => {
            const country = getCountryByAlpha3(code);
            const name = country?.name ?? code;
            return (
              <li key={code} className="ts-sm inline-flex max-w-full items-center gap-1.5 rounded-[8px] bg-grey-50 px-2 py-1 text-grey-900">
                {country && <CircleFlag countryCode={country.alpha2.toLowerCase()} height={16} className="size-4 shrink-0" />}
                <span className="truncate">{name}</span>
                <button type="button" aria-label={`Remove ${name}`} onClick={() => set("countriesOfCitizenship", selected.filter((item) => item !== code))}
                  className="grid size-5 shrink-0 place-items-center rounded text-grey-500 hover:bg-grey-100 hover:text-grey-900">
                  <Close aria-hidden className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <CountryDropdown {...fieldAttrs("countriesOfCitizenship", errors.countriesOfCitizenship, hint)}
        aria-label="Add country of citizenship" placeholder="Add country of citizenship"
        className={countryTrigger} popoverClassName={countryPopover}
        onChange={(country) => {
          if (!selected.includes(country.alpha3)) set("countriesOfCitizenship", [...selected, country.alpha3]);
        }} />
    </ProfileField>
  );
}

function YesNo({ name, label, value, error, onChange }: {
  name: "isVeteran" | "isOpenToRelocating";
  label: string;
  value: boolean | null;
  error?: string;
  onChange: (value: boolean) => void;
}) {
  return (
    <ProfileField name={name} label={label} error={error}>
      <RadioGroup {...fieldAttrs(name, error)} aria-labelledby={`${name}-label`}
        value={value === null ? "" : String(value)} onValueChange={(option) => onChange(option === "true")} className="flex gap-1">
        {([{ value: "true", label: "Yes" }, { value: "false", label: "No" }] as const).map((option) => (
          <label key={option.value} className="ts-sm flex cursor-pointer items-center rounded-[8px] border border-grey-100 px-3 py-1.5 text-grey-500 hover:bg-grey-25 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-purple-400 has-[[data-state=checked]]:bg-grey-50 has-[[data-state=checked]]:text-grey-900">
            <RadioGroupItem value={option.value} className="sr-only" />
            {option.label}
          </label>
        ))}
      </RadioGroup>
    </ProfileField>
  );
}

export function WhereYouAre(props: SectionProps) {
  const { values, errors, set } = props;
  return (
    <div className="flex flex-col gap-4">
      <ProfileInput name="address" label="Street address" autoComplete="street-address" value={values.address}
        onChange={(event) => set("address", event.target.value)} error={errors.address} />
      <div className="grid gap-4 sm:grid-cols-3">
        <ProfileInput name="city" label="City" autoComplete="address-level2" value={values.city}
          onChange={(event) => set("city", event.target.value)} error={errors.city} />
        <ProfileInput name="state" label="State or region" autoComplete="address-level1" value={values.state}
          onChange={(event) => set("state", event.target.value)} error={errors.state} />
        <ProfileInput name="zip" label="Postcode" autoComplete="postal-code" value={values.zip}
          onChange={(event) => set("zip", event.target.value)} error={errors.zip} />
      </div>
      <ProfileField name="countryOfResidence" label="Country you live in" error={errors.countryOfResidence}>
        <CountryDropdown {...fieldAttrs("countryOfResidence", errors.countryOfResidence)}
          defaultValue={values.countryOfResidence} placeholder="Select country"
          onChange={(country) => set("countryOfResidence", country.alpha3)} className={countryTrigger} popoverClassName={countryPopover} />
      </ProfileField>
      <CitizenshipField {...props} />
      <YesNo name="isVeteran" label="Are you a veteran?" value={values.isVeteran} error={errors.isVeteran} onChange={(value) => set("isVeteran", value)} />
    </div>
  );
}

const currencyOptions = CURRENCY_CODES.map((code) => ({ value: code, label: code }));
const numberOrNull = (value: string) => value === "" ? null : Number(value);

export function HowYouWork({ values, errors, set }: SectionProps) {
  return (
    <div className="flex flex-col gap-4">
      <ProfileField name="preferredWorkingArrangement" label="Where you’d like to work" hint="Pick all that suit you." error={errors.preferredWorkingArrangement}>
        <div role="group" aria-labelledby="preferredWorkingArrangement-label"
          aria-describedby="preferredWorkingArrangement-description" aria-invalid={Boolean(errors.preferredWorkingArrangement)}>
          <Toggles value={values.preferredWorkingArrangement} options={[...WORKING_ARRANGEMENT_OPTIONS]}
            onChange={(options) => set("preferredWorkingArrangement", options)} />
        </div>
      </ProfileField>
      <YesNo name="isOpenToRelocating" label="Open to relocating?" value={values.isOpenToRelocating}
        error={errors.isOpenToRelocating} onChange={(value) => set("isOpenToRelocating", value)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <ProfileInput name="noticePeriodDays" label="Notice period" hint="In days. Enter 0 if you can start now."
          type="number" min={0} value={values.noticePeriodDays ?? ""} onChange={(event) => set("noticePeriodDays", numberOrNull(event.target.value))}
          error={errors.noticePeriodDays} />
        <ProfileField name="salaryCurrency" label="Currency" optional error={errors.salaryCurrency}>
          <SearchableSelect id="salaryCurrency" value={values.salaryCurrency ?? "USD"} options={currencyOptions}
            search="Search currency..." placeholder="Select currency" onChange={(value) => set("salaryCurrency", value)} />
        </ProfileField>
        <ProfileInput name="salaryMin" label="Salary from" hint="Yearly." optional type="number" min={0}
          value={values.salaryMin ?? ""} onChange={(event) => set("salaryMin", numberOrNull(event.target.value))} error={errors.salaryMin} />
        <ProfileInput name="salaryMax" label="Salary to" optional type="number" min={0}
          value={values.salaryMax ?? ""} onChange={(event) => set("salaryMax", numberOrNull(event.target.value))} error={errors.salaryMax} />
      </div>
    </div>
  );
}

function LanguagesField({ values, errors, set }: SectionProps) {
  const languages = values.languageProficiencies;
  const error = errors.languageProficiencies;

  function update(index: number, patch: Partial<Values["languageProficiencies"][number]>) {
    set("languageProficiencies", languages.map((language, current) => current === index ? { ...language, ...patch } : language));
  }

  return (
    <ProfileField name="languageProficiencies" label="Languages" error={error}>
      {languages.map(({ language, proficiency }, index) => (
        <div key={index} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2">
          <Input aria-label={`Language ${index + 1}`} placeholder="e.g. English" value={language}
            aria-invalid={Boolean(error && !language)} aria-describedby={error ? "languageProficiencies-description" : undefined}
            onChange={(event) => update(index, { language: event.target.value })} />
          <SearchableSelect id={`proficiency-${index}`} label={`Proficiency ${index + 1}`} value={proficiency}
            invalid={Boolean(error && !proficiency)} describedBy={error ? "languageProficiencies-description" : undefined}
            options={LANGUAGE_PROFICIENCY_OPTIONS} search="Search proficiency..." placeholder="Select"
            onChange={(value) => update(index, { proficiency: value })} />
          <Btn variant="ghost" aria-label={`Remove ${language || `language ${index + 1}`}`}
            onClick={() => set("languageProficiencies", languages.filter((_, current) => current !== index))}><Close /></Btn>
        </div>
      ))}
      <Btn id="languageProficiencies" variant="outline" className="self-start"
        onClick={() => set("languageProficiencies", [...languages, { language: "", proficiency: "" }])}>Add a language</Btn>
    </ProfileField>
  );
}

export function LinksAndLanguages(props: SectionProps) {
  const { values, errors, set } = props;
  return (
    <div className="flex flex-col gap-4">
      <ProfileInput name="linkedinUrl" label="LinkedIn" type="url" value={values.linkedinUrl} placeholder="https://linkedin.com/in/…"
        onChange={(event) => set("linkedinUrl", event.target.value)} error={errors.linkedinUrl} />
      <ProfileInput name="portfolioLink" label="Portfolio or website" type="url" value={values.portfolioLink ?? ""} optional
        onChange={(event) => set("portfolioLink", event.target.value || null)} error={errors.portfolioLink} />
      <LanguagesField {...props} />
      <ProfileSelect name="ethnicity" label="Ethnicity" value={values.ethnicity ?? ""} options={ETHNICITY_OPTIONS}
        placeholder="Select ethnicity" optional error={errors.ethnicity} onChange={(value) => set("ethnicity", value)} />
    </div>
  );
}
