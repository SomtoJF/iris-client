// Phone numbers: a country picker and the number in one bar. The country follows what's typed ("+44…" turns the flag
// to the UK, and so does 44… without the plus once it can only be a UK number), and the number is spaced the way that
// country writes it. Saved as +2348012345678, which is what forms want.
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { AsYouType, getCountries, getCountryCallingCode, isValidPhoneNumber, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import { cn } from "./ui";
import { FIELD, Select } from "./select";
import { Flag } from "./places";

const names = new Intl.DisplayNames(["en"], { type: "region" });
const COUNTRIES = getCountries().map((c) => ({ value: c, label: `${names.of(c) ?? c} (+${getCountryCallingCode(c)})`, short: `+${getCountryCallingCode(c)}`, icon: <Flag code={c} />, keywords: c }))
  .sort((a, b) => a.label.localeCompare(b.label));
const known = (c?: string): c is CountryCode => !!c && COUNTRIES.some((x) => x.value === c);
/** The country to start from: the computer's time zone says where you are; its language is the fallback. */
const here = (() => {
  let found: CountryCode | undefined;
  return () => found ??= (() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const zones = (c: string) => { try { const l = new Intl.Locale(`und-${c}`) as Intl.Locale & { getTimeZones?: () => string[] | undefined }; return l.getTimeZones?.() ?? []; } catch { return []; } };
    return getCountries().find((c) => zones(c).includes(zone)) ?? navigator.languages.map((l) => new Intl.Locale(l).region).find(known) as CountryCode | undefined ?? "US";
  })();
})();
const only = (s: string) => s.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");

/** Guernsey, Jersey and the Isle of Man share the UK's code and look like UK mobiles. Say UK unless one of them was picked. */
const mainland = (c: CountryCode | undefined, now: CountryCode) => (c && c !== now && ["GG", "JE", "IM"].includes(c) ? "GB" : c);

/** What's typed, and the country it belongs to. `text` never repeats the code the picker already shows. */
function read(raw: string, country: CountryCode): { text: string; country: CountryCode; value: string } {
  const s = only(raw);
  if (!s) return { text: "", country, value: "" };
  // A full number typed or pasted without its plus: 2348012345678.
  const plus = s.startsWith("+") ? s : s.startsWith("00") ? `+${s.slice(2)}` : !isValidPhoneNumber(s, country) && isValidPhoneNumber(`+${s}`) ? `+${s}` : null;
  if (plus) {
    const t = new AsYouType(); t.input(plus);
    const n = t.getNumber(), to = mainland(n?.country, country) ?? (n && getCountryCallingCode(country) !== n.countryCallingCode ? getCountries().find((c) => getCountryCallingCode(c) === n.countryCallingCode) : country);
    // Until the code settles on a country, leave it exactly as typed.
    if (!n || !to || !n.nationalNumber) return { text: plus, country: mainland(n?.country, country) ?? country, value: plus };
    return { text: new AsYouType(to).input(n.nationalNumber), country: to, value: n.number };
  }
  const t = new AsYouType(country), text = t.input(s);
  return { text, country, value: t.getNumber()?.number ?? s };
}

export function PhoneInput({ id, value, onChange, home, invalid }: { id?: string; value: string; onChange: (v: string) => void; /** Two-letter country to start from. */ home?: string; invalid?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<CountryCode | null>(null);
  const [typed, setTyped] = useState<{ text: string; value: string } | null>(null);
  const start = known(home) ? home : here();
  // A value that came from outside (saved profile, Discard) is read fresh; while typing, keep what's on screen.
  const saved = useMemo(() => read(value, start), [value, start]);
  const live = typed && typed.value === value;
  const country = live || !value ? picked ?? saved.country : saved.country;
  const text = live ? typed.text : saved.text;

  const set = (raw: string, c = country) => { const r = read(raw, c); setPicked(r.country); setTyped({ text: r.text, value: r.value }); onChange(r.value); };
  // Spacing the number out would throw the cursor to the end when you fix a digit in the middle; put it back.
  const caret = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (caret.current === null || !input.current) return;
    let i = 0; for (let n = caret.current; i < text.length && n > 0; i++) if (/[\d+]/.test(text[i])) n--;
    input.current.setSelectionRange(i, i); caret.current = null;
  });
  const change = (raw: string) => {
    const pos = input.current?.selectionStart ?? raw.length;
    caret.current = pos < raw.length ? only(raw.slice(0, pos)).length : null;
    // Deleting a space or bracket should take the digit before it, or the formatter puts it straight back.
    const back = raw.length < text.length && only(raw) === only(text);
    set(back ? only(raw).slice(0, -1) : raw);
  };
  return (
    <div aria-invalid={invalid || undefined} className={cn(FIELD, "flex h-[38px] items-stretch overflow-hidden focus-within:border-purple-300 focus-within:ring-[3px] focus-within:ring-purple-50")}>
      <Select look="inset" label="Country code" value={country} options={COUNTRIES} onChange={(c) => { set(text.startsWith("+") ? "" : text, c as CountryCode); requestAnimationFrame(() => input.current?.focus()); }} />
      <span aria-hidden className="w-px shrink-0 bg-grey-100" />
      <input ref={input} id={id} type="tel" inputMode="tel" autoComplete="tel" value={text} onChange={(e) => change(e.target.value)} aria-invalid={invalid || undefined}
        className="min-w-0 flex-1 bg-transparent px-3 tabular-nums outline-none" />
    </div>
  );
}
/** Real for its country? Numbers saved before this check existed count too. */
export const phoneOk = (v: string) => !!parsePhoneNumberFromString(v)?.isValid();
