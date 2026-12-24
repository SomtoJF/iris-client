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
const COUNTRIES: Record<string, string> = {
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

const COUNTRY_ALIASES: Record<string, string> = { uk: "United Kingdom", usa: "United States", us: "United States", uae: "United Arab Emirates" };

export function locationCountryCode(label: string) {
  const place = label.split(",").at(-1)?.trim() ?? label;
  const alias = place.toLowerCase();
  const country = Object.hasOwn(COUNTRY_ALIASES, alias) ? COUNTRY_ALIASES[alias] : place;
  return Object.hasOwn(COUNTRIES, country) ? COUNTRIES[country] : undefined;
}

export const POPULAR_PLACES = ["Remote", "United Kingdom", "United States", "Nigeria", "Germany", "Canada"];
export const POPULAR_TITLES = ["Product Designer", "Software Engineer", "Product Manager", "Data Analyst", "UX Researcher", "Frontend Engineer"];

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
