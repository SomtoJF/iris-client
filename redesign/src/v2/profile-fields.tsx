// The application profile in the v2 language. Same fields, ids and rules as components/profile-form
// (normalise, validate and the section field lists are reused), drawn with the v2 form kit, so
// onboarding and Settings → Profile look like the rest of the Suggested build.
import type { ReactNode } from "react";
import type { Profile } from "@/lib/api";
import { validate, type Errors } from "@/components/profile-form";
import { COUNTRIES, countryName, ETHNICITIES, GENDERS, PROFICIENCY } from "@/lib/options";
import { Btn, IconBtn } from "./ui";
import { DateInput, Field, Input, Segment, Select } from "./form";
import { Flag } from "./places";
import { SuggestTags } from "./pickers";
import { PhoneInput, phoneOk } from "./phone";
import { LANGUAGES } from "./languages";
import * as I from "./icons";

type P = { v: Profile; set: (patch: Partial<Profile>) => void; e: Errors };
const Two = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;
const opts = (xs: readonly (readonly [string, string])[]) => xs.map(([value, label]) => ({ value, label }));
// iris-api stores three-letter country codes; the flags are filed under the two-letter ones.
const ISO2: Record<string, string> = Object.fromEntries(("ARG:AR AUS:AU AUT:AT BEL:BE BRA:BR CAN:CA CHL:CL CHN:CN COL:CO CZE:CZ DNK:DK EGY:EG EST:EE ETH:ET FIN:FI FRA:FR DEU:DE GHA:GH GRC:GR HKG:HK HUN:HU IND:IN IDN:ID IRL:IE "
  + "ISR:IL ITA:IT JPN:JP KEN:KE MYS:MY MEX:MX MAR:MA NLD:NL NZL:NZ NGA:NG NOR:NO PAK:PK PER:PE PHL:PH POL:PL PRT:PT ROU:RO RWA:RW SAU:SA SEN:SN SGP:SG ZAF:ZA KOR:KR ESP:ES "
  + "SWE:SE CHE:CH TWN:TW TZA:TZ THA:TH TUR:TR UGA:UG UKR:UA ARE:AE GBR:GB USA:US VNM:VN ZMB:ZM ZWE:ZW").split(" ").map((x) => x.split(":")));
const NAMES = COUNTRIES.map(([, name]) => name);
const codeOf = (name: string) => COUNTRIES.find(([, n]) => n === name)?.[0] ?? name;
const COUNTRY_OPTIONS = COUNTRIES.map(([value, label]) => ({ value, label, icon: <Flag code={ISO2[value]} /> }));
const withHttps = (s: string) => (s.trim() && !/^https?:\/\//i.test(s.trim()) ? `https://${s.trim()}` : s.trim().replace(/^http:/i, "https:"));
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
        <Field label="Phone" htmlFor="phone" error={e.phone} ><PhoneInput id="phone" value={v.phone} onChange={(phone) => set({ phone })} home={ISO2[v.countryOfResidence]} invalid={!!e.phone} /></Field>
      </Two>
      <Two>
        <Field label="Date of birth" htmlFor="dob" error={e.dateOfBirth}><DateInput id="dob" value={v.dateOfBirth} onChange={(dateOfBirth) => set({ dateOfBirth })} invalid={!!e.dateOfBirth} /></Field>
        <Field label="Gender" htmlFor="gender" error={e.gender}>
          <Select id="gender" label="Gender" value={v.gender} onChange={(gender) => set({ gender })} invalid={!!e.gender} options={opts(GENDERS)} />
        </Field>
      </Two>
    </div>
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
        <Select id="cor" label="Country you live in" placeholder="Choose a country…" value={v.countryOfResidence} onChange={(countryOfResidence) => set({ countryOfResidence })} invalid={!!e.countryOfResidence} options={COUNTRY_OPTIONS} />
      </Field>
      <Field label="Citizenship" htmlFor="coc" error={e.countriesOfCitizenship} hint="Add every country you hold a passport for.">
        <SuggestTags only id="coc" label="Citizenship" placeholder="Choose a country" invalid={!!e.countriesOfCitizenship} options={NAMES} popular={v.countryOfResidence ? [countryName(v.countryOfResidence)] : []}
          value={v.countriesOfCitizenship.map(countryName)} onChange={(xs) => set({ countriesOfCitizenship: xs.map(codeOf) })} icon={(n) => <Flag code={ISO2[codeOf(n)]} />} />
      </Field>
      <Field label="Are you a veteran?">
        <Segment label="Are you a veteran?" value={v.isVeteran ? "yes" : "no"} onChange={(x) => set({ isVeteran: x === "yes" })} options={[{ value: "no", label: "No" }, { value: "yes", label: "Yes" }]} />
      </Field>
    </div>
  );
}

function WorkLinks({ v, set, e }: P) {
  const langs = v.languageProficiencies;
  const upd = (i: number, patch: Partial<{ language: string; proficiency: string }>) => set({ languageProficiencies: langs.map((l, k) => (k === i ? { ...l, ...patch } : l)) });
  // Each language once: what another row has is left out. One saved before this list existed stays as it was written.
  const languages = (now: string) => [...new Set([...(now ? [now] : []), ...LANGUAGES])].filter((l) => l === now || !langs.some((x) => x.language === l)).sort().map((l) => ({ value: l, label: l }));
  return (
    <div className="flex flex-col gap-5">
      <Field label="Open to relocating?">
        <Segment label="Open to relocating?" value={v.isOpenToRelocating === null ? "unset" : v.isOpenToRelocating ? "yes" : "no"}
          onChange={(x) => set({ isOpenToRelocating: x === "unset" ? null : x === "yes" })}
          options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }, { value: "unset", label: "Depends" }]} />
      </Field>
      <Field label="Notice period" htmlFor="notice" error={e.noticePeriodDays} hint="In days. 0 if you can start now." optional className="sm:max-w-[calc(50%-8px)]">
        <Input id="notice" inputMode="numeric" value={v.noticePeriodDays ?? ""} onChange={(x) => set({ noticePeriodDays: digits(x.target.value) })} />
      </Field>
      <Field label="LinkedIn" htmlFor="li" error={e.linkedinUrl}><Input id="li" inputMode="url" placeholder="linkedin.com/in/…" value={v.linkedinUrl} onChange={(x) => set({ linkedinUrl: x.target.value })} onBlur={() => set({ linkedinUrl: withHttps(v.linkedinUrl) })} aria-invalid={!!e.linkedinUrl} /></Field>
      <Field label="Portfolio or website" htmlFor="pf" error={e.portfolioLink} optional><Input id="pf" inputMode="url" placeholder="yoursite.com" value={v.portfolioLink ?? ""} onChange={(x) => set({ portfolioLink: x.target.value || null })} onBlur={() => v.portfolioLink && set({ portfolioLink: /^http/i.test(v.portfolioLink) ? v.portfolioLink : withHttps(v.portfolioLink) })} aria-invalid={!!e.portfolioLink} /></Field>
      <Field label="Languages" error={e.languageProficiencies} optional>
        <div className="flex flex-col gap-2">
          {langs.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
              <Select label="Language" placeholder="Language" value={l.language} onChange={(language) => upd(i, { language })} options={languages(l.language)} />
              <Select label="Level" placeholder="Level" value={l.proficiency} onChange={(proficiency) => upd(i, { proficiency })} options={opts(PROFICIENCY)} />
              <IconBtn label={`Remove ${l.language || "language"}`} onClick={() => set({ languageProficiencies: langs.filter((_, k) => k !== i) })}><I.Close /></IconBtn>
            </div>
          ))}
          <Btn variant="outline" className="self-start" onClick={() => set({ languageProficiencies: [...langs, { language: "", proficiency: "" }] })}><I.Add />Add a language</Btn>
        </div>
      </Field>
      <Field label="Ethnicity" htmlFor="eth" optional hint="Some forms ask for this for equal-opportunity reporting.">
        <Select id="eth" label="Ethnicity" placeholder="Prefer not to say" value={v.ethnicity ?? ""} onChange={(ethnicity) => set({ ethnicity })} options={opts(ETHNICITIES)} />
      </Field>
    </div>
  );
}

/** The shared rules, plus a real check on the phone number. */
export function check(v: Profile, fields: readonly string[]): Errors {
  const e = validate(v, fields);
  if (fields.includes("phone") && !e.phone && !phoneOk(v.phone)) e.phone = "That number looks incomplete.";
  return e;
}
/** The profile, in three parts. Work arrangement and salary aren't here: they're asked once, with the job search, and
 *  copied to the profile from there (`syncProfile`). */
export const PROFILE_SECTIONS = [
  { id: "about", title: "About you", lead: "The basics every application asks for.", Body: AboutYou, fields: ["firstName", "lastName", "email", "phone", "dateOfBirth", "gender"] },
  { id: "where", title: "Where you are", lead: "Your address and where you're allowed to work.", Body: WhereYouAre, fields: ["address", "city", "state", "zip", "countryOfResidence", "countriesOfCitizenship"] },
  { id: "work", title: "Work and links", lead: "The last few questions forms like to ask.", Body: WorkLinks, fields: ["noticePeriodDays", "linkedinUrl", "portfolioLink", "languageProficiencies"] },
] as const;
export type ProfileSectionDef = (typeof PROFILE_SECTIONS)[number];
