// Company logos, from the site the job lives on.
//
// 1. Take the host of the job URL. If it's the company's own site (stripe.com/jobs, careers.airbnb.com) that's the domain.
// 2. If it's a job board (Greenhouse, Lever, Ashby, Workday…), the company is the first path segment or subdomain;
//    look its domain up by name.
// 3. Domains we ship a logo for load from /logos (crisp, offline). Anything else comes from a favicon service, and
//    the badge falls back to the company's initial if that fails.

const LOCAL = new Set([
  "airbnb.com", "andela.com", "arc.net", "canva.com", "chippercash.com", "duolingo.com", "figma.com", "flutterwave.com",
  "github.com", "kuda.com", "linear.app", "mercury.com", "moniepoint.com", "monzo.com", "notion.so", "paystack.com",
  "raycast.com", "revolut.com", "spotify.com", "stripe.com", "vercel.com", "wise.com",
]);

// Company name or job-board slug → domain, for names whose domain isn't simply name.com.
const BY_NAME: Record<string, string> = {
  linear: "linear.app", notion: "notion.so", arc: "arc.net", chippercash: "chippercash.com", "chipper cash": "chippercash.com",
};

const BOARDS = [
  "greenhouse.io", "lever.co", "ashbyhq.com", "workable.com", "myworkdayjobs.com", "smartrecruiters.com", "bamboohr.com",
  "recruitee.com", "teamtailor.com", "breezy.hr", "jobvite.com", "icims.com", "rippling.com", "wellfound.com",
  "linkedin.com", "indeed.com", "glassdoor.com", "example.com",
];

const SECOND_LEVEL = new Set(["co", "com", "org", "net", "ac", "gov"]);

function registrable(host: string) {
  const parts = host.toLowerCase().replace(/\.$/, "").split(".");
  if (parts.length <= 2) return parts.join(".");
  const keep = SECOND_LEVEL.has(parts[parts.length - 2]) && parts[parts.length - 1].length === 2 ? 3 : 2;
  return parts.slice(-keep).join(".");
}

const norm = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9 ]/g, "");

function domainForName(name: string) {
  const n = norm(name);
  if (!n) return null;
  if (BY_NAME[n]) return BY_NAME[n];
  const flat = n.replace(/ /g, "");
  if (BY_NAME[flat]) return BY_NAME[flat];
  const guess = `${flat}.com`;
  return LOCAL.has(guess) ? guess : null;
}

export function companyDomain(url: string | undefined, companyName: string): string | null {
  // A company we already know beats a careers microsite (lifeatcanva.com, wise.jobs).
  const known = domainForName(companyName);
  if (known && LOCAL.has(known)) return known;
  try {
    if (url && /^https?:/.test(url)) {
      const u = new URL(url);
      const root = registrable(u.hostname);
      if (!BOARDS.includes(root)) return root;
      // Job board: the company is usually the subdomain (acme.bamboohr.com) or the first path segment.
      const sub = u.hostname.split(".").slice(0, -root.split(".").length).filter((p) => !["www", "jobs", "boards", "apply", "careers"].includes(p))[0];
      const seg = u.pathname.split("/").filter(Boolean)[0];
      return domainForName(sub ?? "") ?? domainForName(seg ?? "") ?? domainForName(companyName);
    }
  } catch { /* not a URL */ }
  return domainForName(companyName);
}

export function logoSrc(url: string | undefined, companyName: string): string | null {
  const d = companyDomain(url, companyName);
  if (!d) return null;
  return logoSrcForDomain(d);
}

export function logoSrcForDomain(domain: string): string {
  return LOCAL.has(domain) ? `/logos/${domain}.png` : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}
