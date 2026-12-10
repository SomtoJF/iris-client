// The application profile in the v2 language. Same fields, ids and rules as components/profile-form
// (normalise, validate and the section field lists are reused), drawn with the v2 form kit, so
// onboarding and Settings → Profile look like the rest of the Suggested build.
import type { ReactNode } from "react";
import type { Profile } from "@/lib/api";
import type { Errors } from "@/components/profile-form";
import { ARRANGEMENTS, COUNTRIES, countryName, CURRENCIES, ETHNICITIES, GENDERS, PROFICIENCY } from "@/lib/options";
import { Btn, IconBtn } from "./ui";
import { Field, Input, Segment, Select, Toggles } from "./form";
import * as I from "./icons";

type P = { v: Profile; set: (patch: Partial<Profile>) => void; e: Errors };
const Two = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;
const digits = (s: string) => (s.replace(/\D/g, "") === "" ? null : Number(s.replace(/\D/g, "")));

function AboutYou({ v, set, e }: P) {
  return (
    <div className="flex flex-col gap-4">
      <Two>
        <Field label="First name" htmlFor="firstName" error={e.firstName}><Input id="firstName" value={v.firstName} onChange={(x) => set({ firstName: x.target.value })} autoComplete="given-name" aria-invalid={!!e.firstName} /></Field>
        <Field label="Last name" htmlFor="lastName" error={e.lastName}><Input id="lastName" value={v.lastName} onChange={(x) => set({ lastName: x.target.value })} autoComplete="family-name" aria-invalid={!!e.lastName} /></Field>
      </Two>
      <Two>
        <Field label="Email for applications" htmlFor="email" error={e.email}><Input id="email" type="email" value={v.email} onChange={(x) => set({ email: x.target.value })} autoComplete="email" aria-invalid={!!e.email} /></Field>
        <Field label="Phone" htmlFor="phone" error={e.phone} hint="With country code, like +234…"><Input id="phone" type="tel" value={v.phone} onChange={(x) => set({ phone: x.target.value })} autoComplete="tel" aria-invalid={!!e.phone} /></Field>
      </Two>
      <Two>
        <Field label="Date of birth" htmlFor="dob" error={e.dateOfBirth}><Input id="dob" type="date" value={v.dateOfBirth} onChange={(x) => set({ dateOfBirth: x.target.value })} aria-invalid={!!e.dateOfBirth} /></Field>
        <Field label="Gender" htmlFor="gender" error={e.gender}>
          <Select id="gender" value={v.gender} onChange={(x) => set({ gender: x.target.value })} aria-invalid={!!e.gender}>
            <option value="" disabled>Choose…</option>{GENDERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </Select>
        </Field>
      </Two>
    </div>
  );
}

function WhereYouAre({ v, set, e }: P) {
  const add = (c: string) => c && !v.countriesOfCitizenship.includes(c) && set({ countriesOfCitizenship: [...v.countriesOfCitizenship, c] });
  return (
    <div className="flex flex-col gap-4">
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
        <div className="flex flex-col gap-2">
          {!!v.countriesOfCitizenship.length && (
            <div className="flex flex-wrap gap-1.5">
              {v.countriesOfCitizenship.map((c) => (
                <span key={c} className="ts-sm inline-flex h-7 items-center gap-1 rounded-[8px] bg-grey-50 pl-2.5 pr-1 text-grey-900">
                  {countryName(c)}
                  <button type="button" aria-label={`Remove ${countryName(c)}`} onClick={() => set({ countriesOfCitizenship: v.countriesOfCitizenship.filter((x) => x !== c) })}
                    className="grid size-5 place-items-center rounded-[6px] text-grey-400 hover:bg-grey-100 hover:text-grey-900"><I.Close className="size-3.5" /></button>
                </span>
              ))}
            </div>
          )}
          <Select id="coc" value="" onChange={(x) => add(x.target.value)} aria-invalid={!!e.countriesOfCitizenship}>
            <option value="">{v.countriesOfCitizenship.length ? "Add another…" : "Choose a country…"}</option>
            {COUNTRIES.filter(([c]) => !v.countriesOfCitizenship.includes(c)).map(([c, n]) => <option key={c} value={c}>{n}</option>)}
          </Select>
        </div>
      </Field>
      <Field label="Are you a veteran?">
        <Segment label="Are you a veteran?" value={v.isVeteran ? "yes" : "no"} onChange={(x) => set({ isVeteran: x === "yes" })} options={[{ value: "no", label: "No" }, { value: "yes", label: "Yes" }]} />
      </Field>
    </div>
  );
}

function HowYouWork({ v, set, e }: P) {
  return (
    <div className="flex flex-col gap-5">
      <Field label="Where you'd like to work" hint="Pick all that suit you.">
        <Toggles value={v.preferredWorkingArrangement} onChange={(x) => set({ preferredWorkingArrangement: x })} options={ARRANGEMENTS.map(([value, label]) => ({ value, label }))} />
      </Field>
      <Field label="Open to relocating?">
        <Segment label="Open to relocating?" value={v.isOpenToRelocating === null ? "unset" : v.isOpenToRelocating ? "yes" : "no"}
          onChange={(x) => set({ isOpenToRelocating: x === "unset" ? null : x === "yes" })}
          options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }, { value: "unset", label: "Depends" }]} />
      </Field>
      <Two>
        <Field label="Notice period" htmlFor="notice" error={e.noticePeriodDays} hint="In days. 0 if you can start now." optional>
          <Input id="notice" inputMode="numeric" value={v.noticePeriodDays ?? ""} onChange={(x) => set({ noticePeriodDays: digits(x.target.value) })} />
        </Field>
        <Field label="Currency" htmlFor="cur" optional>
          <Select id="cur" value={v.salaryCurrency} onChange={(x) => set({ salaryCurrency: x.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select>
        </Field>
      </Two>
      <Two>
        <Field label="Salary from" htmlFor="smin" optional hint="Yearly."><Input id="smin" inputMode="numeric" value={v.salaryMin ?? ""} onChange={(x) => set({ salaryMin: digits(x.target.value) })} /></Field>
        <Field label="Salary to" htmlFor="smax" optional error={e.salaryMax}><Input id="smax" inputMode="numeric" value={v.salaryMax ?? ""} onChange={(x) => set({ salaryMax: digits(x.target.value) })} aria-invalid={!!e.salaryMax} /></Field>
      </Two>
    </div>
  );
}

function LinksLanguages({ v, set, e }: P) {
  const langs = v.languageProficiencies;
  const upd = (i: number, patch: Partial<{ language: string; proficiency: string }>) => set({ languageProficiencies: langs.map((l, k) => (k === i ? { ...l, ...patch } : l)) });
  return (
    <div className="flex flex-col gap-5">
      <Field label="LinkedIn" htmlFor="li" error={e.linkedinUrl}><Input id="li" type="url" placeholder="https://linkedin.com/in/…" value={v.linkedinUrl} onChange={(x) => set({ linkedinUrl: x.target.value })} aria-invalid={!!e.linkedinUrl} /></Field>
      <Field label="Portfolio or website" htmlFor="pf" error={e.portfolioLink} optional><Input id="pf" type="url" placeholder="https://" value={v.portfolioLink ?? ""} onChange={(x) => set({ portfolioLink: x.target.value || null })} aria-invalid={!!e.portfolioLink} /></Field>
      <Field label="Languages" error={e.languageProficiencies} optional>
        <div className="flex flex-col gap-2">
          {langs.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
              <Input aria-label="Language" placeholder="Language" value={l.language} onChange={(x) => upd(i, { language: x.target.value })} />
              <Select aria-label="Level" value={l.proficiency} onChange={(x) => upd(i, { proficiency: x.target.value })}>
                <option value="" disabled>Level…</option>{PROFICIENCY.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </Select>
              <IconBtn label={`Remove ${l.language || "language"}`} onClick={() => set({ languageProficiencies: langs.filter((_, k) => k !== i) })}><I.Close /></IconBtn>
            </div>
          ))}
          <Btn variant="outline" className="self-start" onClick={() => set({ languageProficiencies: [...langs, { language: "", proficiency: "" }] })}><I.Add />Add a language</Btn>
        </div>
      </Field>
      <Field label="Ethnicity" htmlFor="eth" optional hint="Some forms ask for this for equal-opportunity reporting.">
        <Select id="eth" value={v.ethnicity ?? ""} onChange={(x) => set({ ethnicity: x.target.value })}>
          <option value="">Prefer not to say</option>{ETHNICITIES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </Select>
      </Field>
    </div>
  );
}

/** Same ids, titles and validated fields as the shared SECTIONS; only the bodies differ. */
export const PROFILE_SECTIONS = [
  { id: "about", title: "About you", lead: "The basics every application asks for.", Body: AboutYou, fields: ["firstName", "lastName", "email", "phone", "dateOfBirth", "gender"] },
  { id: "where", title: "Where you are", lead: "Your address and where you're allowed to work.", Body: WhereYouAre, fields: ["address", "city", "state", "zip", "countryOfResidence", "countriesOfCitizenship"] },
  { id: "work", title: "How you work", lead: "So Iris only says yes to roles that fit.", Body: HowYouWork, fields: ["noticePeriodDays", "salaryMax"] },
  { id: "links", title: "Links and languages", lead: "The last few questions forms like to ask.", Body: LinksLanguages, fields: ["linkedinUrl", "portfolioLink", "languageProficiencies"] },
] as const;
export type ProfileSectionDef = (typeof PROFILE_SECTIONS)[number];
