// Lists and helpers behind the Autopilot pickers: job titles, places (Remote, countries, cities) and currencies,
// a forgiving matcher that catches spelling mistakes, and the small icons each one shows with (globe, flag, PDF).
// Locations are stored as plain strings: "Remote", "United Kingdom" or "London, United Kingdom".
import type { ComponentType, SVGProps } from "react";
import * as Flags from "country-flag-icons/react/3x2";
import { cn } from "./ui";
import * as I from "./icons";

// ---------- job titles

export const JOB_TITLES = [
  "Product Designer", "Senior Product Designer", "Lead Product Designer", "Staff Product Designer", "Principal Product Designer",
  "UX Designer", "Senior UX Designer", "UI Designer", "UX/UI Designer", "Interaction Designer", "Visual Designer",
  "Design Engineer", "Brand Designer", "Graphic Designer", "Motion Designer", "Content Designer", "Service Designer",
  "Design Systems Designer", "UX Researcher", "Senior UX Researcher", "UX Writer", "Design Manager", "Head of Design",
  "Creative Director", "Art Director", "Illustrator", "Web Designer", "Mobile Designer",
  "Software Engineer", "Senior Software Engineer", "Staff Software Engineer", "Frontend Engineer", "Senior Frontend Engineer",
  "Backend Engineer", "Full Stack Engineer", "Mobile Engineer", "iOS Engineer", "Android Engineer", "React Native Developer",
  "DevOps Engineer", "Site Reliability Engineer", "Platform Engineer", "Machine Learning Engineer", "QA Engineer",
  "Security Engineer", "Engineering Manager", "Data Engineer", "Data Scientist", "Data Analyst", "Business Analyst",
  "Analytics Engineer", "Product Manager", "Senior Product Manager", "Product Owner", "Technical Product Manager",
  "Program Manager", "Project Manager", "Product Marketing Manager", "Marketing Manager", "Growth Marketer",
  "Content Marketer", "Social Media Manager", "SEO Specialist", "Copywriter", "Community Manager",
  "Customer Success Manager", "Account Executive", "Sales Development Representative", "Operations Manager",
  "Recruiter", "Technical Recruiter", "People Partner", "Financial Analyst", "Accountant", "Solutions Engineer",
];

// ---------- places

/** Country name → ISO code, for the flag. */
export const COUNTRIES: Record<string, string> = {
  "United States": "US", "United Kingdom": "GB", Canada: "CA", Ireland: "IE", Germany: "DE", France: "FR",
  Netherlands: "NL", Spain: "ES", Portugal: "PT", Italy: "IT", Sweden: "SE", Denmark: "DK", Norway: "NO", Finland: "FI",
  Switzerland: "CH", Poland: "PL", Estonia: "EE", Nigeria: "NG", Ghana: "GH", Kenya: "KE", "South Africa": "ZA",
  Egypt: "EG", Rwanda: "RW", "United Arab Emirates": "AE", "Saudi Arabia": "SA", India: "IN", Singapore: "SG",
  Japan: "JP", Australia: "AU", "New Zealand": "NZ", Brazil: "BR", Mexico: "MX",
};
const CITIES: Array<[string, string]> = [
  ["London", "United Kingdom"], ["Manchester", "United Kingdom"], ["Edinburgh", "United Kingdom"], ["Bristol", "United Kingdom"],
  ["Lagos", "Nigeria"], ["Abuja", "Nigeria"], ["Port Harcourt", "Nigeria"], ["Accra", "Ghana"], ["Nairobi", "Kenya"],
  ["Cape Town", "South Africa"], ["Johannesburg", "South Africa"], ["Kigali", "Rwanda"], ["Cairo", "Egypt"],
  ["New York", "United States"], ["San Francisco", "United States"], ["Seattle", "United States"], ["Austin", "United States"],
  ["Los Angeles", "United States"], ["Boston", "United States"], ["Chicago", "United States"],
  ["Toronto", "Canada"], ["Vancouver", "Canada"], ["Montreal", "Canada"], ["Dublin", "Ireland"],
  ["Berlin", "Germany"], ["Munich", "Germany"], ["Hamburg", "Germany"], ["Paris", "France"], ["Amsterdam", "Netherlands"],
  ["Barcelona", "Spain"], ["Madrid", "Spain"], ["Lisbon", "Portugal"], ["Milan", "Italy"], ["Stockholm", "Sweden"],
  ["Copenhagen", "Denmark"], ["Oslo", "Norway"], ["Helsinki", "Finland"], ["Zurich", "Switzerland"], ["Warsaw", "Poland"],
  ["Tallinn", "Estonia"], ["Dubai", "United Arab Emirates"], ["Riyadh", "Saudi Arabia"], ["Bengaluru", "India"],
  ["Singapore", "Singapore"], ["Tokyo", "Japan"], ["Sydney", "Australia"], ["Melbourne", "Australia"],
  ["Auckland", "New Zealand"], ["São Paulo", "Brazil"], ["Mexico City", "Mexico"],
];
export const PLACES = ["Remote", ...Object.keys(COUNTRIES), ...CITIES.map(([c, n]) => `${c}, ${n}`)];

export type Place = { label: string; kind: "remote" | "country" | "city" | "other"; name: string; country?: string; code?: string };
/** Older entries say "UK" or "USA"; read them as the full country. */
const ALIAS: Record<string, string> = { uk: "United Kingdom", usa: "United States", us: "United States", uae: "United Arab Emirates" };
export function place(label: string): Place {
  if (/^remote\b/i.test(label)) return { label, kind: "remote", name: "Remote" };
  if (COUNTRIES[label]) return { label, kind: "country", name: label, country: label, code: COUNTRIES[label] };
  const [city, rest] = label.split(/,\s*/);
  const country = rest ? ALIAS[rest.toLowerCase()] ?? rest : undefined;
  if (country && COUNTRIES[country]) return { label, kind: "city", name: city, country, code: COUNTRIES[country] };
  return { label, kind: "other", name: label };
}

/** A small 3:2 flag with a hairline, so white flags still read on white. */
export function Flag({ code, className }: { code: string; className?: string }) {
  const F = (Flags as Record<string, ComponentType<SVGProps<SVGSVGElement>>>)[code];
  if (!F) return <I.MapPin className={className} />;
  return <span className={cn("inline-grid h-3 w-[18px] shrink-0 overflow-hidden rounded-[3px] shadow-[0_0_0_0.6px_rgba(0,0,0,0.12)]", className)}><F className="size-full" /></span>;
}
/** Globe for Remote, the country's flag for a country or city, a pin for anything else. */
export function PlaceIcon({ label, className }: { label: string; className?: string }) {
  const p = place(label);
  if (p.kind === "remote") return <I.Globe className={cn("size-4 shrink-0 text-grey-500", className)} />;
  if (p.code) return <Flag code={p.code} className={className} />;
  return <I.MapPin className={cn("size-4 shrink-0 text-grey-400", className)} />;
}
/** The grey note on the right of a place in a suggestion list. */
export function describePlace(v: string) {
  const x = place(v);
  return x.kind === "remote" ? "Work from anywhere" : x.kind === "country" ? "Anywhere in the country" : x.kind === "city" ? "City" : null;
}
export const POPULAR_PLACES = ["Remote", "United Kingdom", "United States", "Nigeria", "Germany", "Canada"];
export const POPULAR_TITLES = ["Product Designer", "Software Engineer", "Product Manager", "Data Analyst", "UX Researcher", "Frontend Engineer"];

/** "Remote +1", "United Kingdom +2": the first place at country level, then how many more. */
export function placeSummary(labels: string[]) {
  if (!labels.length) return null;
  const p = place(labels[0]);
  return { first: labels[0], text: p.kind === "remote" ? "Remote" : p.country ?? p.name, more: labels.length - 1 };
}

// ---------- currencies

export const CURRENCIES: Array<{ code: string; flag: string; name: string; country: string }> = [
  { code: "USD", flag: "US", name: "US dollar", country: "United States" },
  { code: "GBP", flag: "GB", name: "British pound", country: "United Kingdom" },
  { code: "EUR", flag: "EU", name: "Euro", country: "Euro area" },
  { code: "NGN", flag: "NG", name: "Nigerian naira", country: "Nigeria" },
  { code: "CAD", flag: "CA", name: "Canadian dollar", country: "Canada" },
  { code: "AUD", flag: "AU", name: "Australian dollar", country: "Australia" },
  { code: "GHS", flag: "GH", name: "Ghanaian cedi", country: "Ghana" },
  { code: "KES", flag: "KE", name: "Kenyan shilling", country: "Kenya" },
  { code: "ZAR", flag: "ZA", name: "South African rand", country: "South Africa" },
  { code: "INR", flag: "IN", name: "Indian rupee", country: "India" },
  { code: "AED", flag: "AE", name: "UAE dirham", country: "United Arab Emirates" },
];

// ---------- PDF file icon

/** A page with a red PDF tab: the file type at a glance, wherever a resume is picked or shown. */
export function PdfIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 22" fill="none" aria-hidden className={cn("h-[22px] w-5 shrink-0", className)}>
      <path d="M4 1.5h8.2L17 6.3V19a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 2.5 19V3A1.5 1.5 0 0 1 4 1.5Z" fill="#fff" stroke="#D9D9DE" />
      <path d="M12 1.6V5a1.3 1.3 0 0 0 1.3 1.3h3.6" stroke="#D9D9DE" />
      <rect x="0.5" y="10.5" width="14" height="7" rx="1.6" fill="#E5484D" />
      <text x="7.5" y="15.9" textAnchor="middle" fontSize="5.2" fontWeight="700" fill="#fff" fontFamily="ui-sans-serif, system-ui, sans-serif" letterSpacing="0.2">PDF</text>
    </svg>
  );
}

// ---------- matching that forgives typos

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9/ ]+/g, " ").replace(/\s+/g, " ").trim();
/** Edit distance with swaps counted once ("desinger" is one step from "designer"). */
function dist(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    const c = a[i - 1] === b[j - 1] ? 0 : 1;
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
const allow = (n: number) => (n >= 7 ? 2 : n >= 4 ? 1 : 0);
/** How far one typed word is from a word in the option: 0 when it starts it, the typo count when close, null when not. */
function wordCost(q: string, w: string, last: boolean) {
  if (w.startsWith(q)) return 0;
  const whole = dist(q, w);
  // The word being typed can still be half finished, so compare it with the same length of the option's word.
  const part = last && w.length > q.length ? dist(q, w.slice(0, q.length)) : whole;
  const c = Math.min(whole, part);
  return c <= allow(q.length) ? c : null;
}

export type Suggestion = { value: string; typos: number };
/**
 * Options that fit what's typed, best first. Exact starts beat words inside, and typos are allowed in
 * proportion to word length. `typos` tells the picker when to say "Did you mean".
 */
export function suggest(text: string, options: string[], taken: string[] = [], limit = 6): Suggestion[] {
  const q = norm(text);
  const out: Array<Suggestion & { score: number }> = [];
  const skip = new Set(taken.map(norm));
  if (!q) return [];
  const qs = q.split(" ");
  for (const o of options) {
    const n = norm(o);
    if (skip.has(n)) continue;
    if (n.startsWith(q)) { out.push({ value: o, typos: 0, score: 0 + n.length / 1000 }); continue; }
    if (n.includes(q)) { out.push({ value: o, typos: 0, score: 1 + n.length / 1000 }); continue; }
    const ws = n.split(" ");
    let cost = 0, ok = true;
    qs.forEach((w, i) => {
      if (!ok) return;
      const best = ws.reduce<number | null>((b, x) => { const c = wordCost(w, x, i === qs.length - 1); return c === null ? b : b === null ? c : Math.min(b, c); }, null);
      if (best === null) ok = false; else cost += best;
    });
    if (ok) out.push({ value: o, typos: cost, score: 2 + cost + n.length / 1000 });
  }
  return out.sort((a, b) => a.score - b.score).slice(0, limit).map(({ value, typos }) => ({ value, typos }));
}
