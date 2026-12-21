import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const ARRANGEMENTS = [
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "in_office", label: "In office" },
] as const;

export const SENIORITY = [
  { value: "junior", label: "Junior" },
  { value: "mid", label: "Mid" },
  { value: "senior", label: "Senior" },
  { value: "lead", label: "Lead" },
] as const;

type Arrangement = (typeof ARRANGEMENTS)[number]["value"];
type Seniority = (typeof SENIORITY)[number]["value"];

export interface Rules {
  mode: "review" | "auto";
  autoThreshold: number;
  dailyLimit: number;
  resumeId: string | null;
  targets: {
    titles: string[];
    locations: string[];
    arrangements: Arrangement[];
    seniority: Seniority[];
    salaryFloor: number | null;
    currency: string;
    postedWithinDays: number;
    needsSponsorship: boolean;
    excludeCompanies: string[];
    excludeKeywords: string[];
  };
}

export const RESUMES = [
  { id: "res_01", name: "Product Design — 2026" },
  { id: "res_02", name: "UX Research focus" },
  { id: "res_03", name: "resume-old-v3.docx" },
];

export type MatchStatus = "new" | "approved" | "skipped";
type Reason = { kind: "good" | "warn" | "bad"; text: string };

export interface Match {
  id: string;
  title: string;
  companyName: string;
  domain: string;
  url: string;
  fit: number;
  location: string;
  arrangement: Arrangement;
  salary: string | null;
  postedAt: string;
  reasons: Reason[];
  summary: string;
  status: MatchStatus;
}

const SITES = {
  Raycast: ["raycast.com", "https://www.raycast.com/careers"],
  Wise: ["wise.com", "https://wise.jobs/job"],
  Moniepoint: ["moniepoint.com", "https://moniepoint.com/careers"],
  Mercury: ["mercury.com", "https://mercury.com/jobs"],
  Arc: ["arc.net", "https://jobs.ashbyhq.com/arc"],
  Andela: ["andela.com", "https://andela.com/careers"],
  "Chipper Cash": ["chippercash.com", "https://jobs.lever.co/chippercash"],
};

function match(
  title: string, companyName: keyof typeof SITES, fit: number, location: string, arrangement: Arrangement,
  salary: string | null, daysAgo: number, reasons: Reason[], summary: string,
): Match {
  const [domain, url] = SITES[companyName];
  return {
    id: `mt_${companyName.toLowerCase().replace(/\W+/g, "")}`,
    title, companyName, domain, url, fit, location, arrangement, salary, reasons, summary,
    postedAt: new Date(Date.now() - (daysAgo * 24 + 3) * 3_600_000).toISOString(),
    status: "new",
  };
}

export const MATCHES = [
  match("Product Designer", "Raycast", 94, "Remote (Europe)", "remote", "€95k – €120k", 0,
    [{ kind: "good", text: "Title matches “Product Designer”" }, { kind: "good", text: "Remote, within your time zones" }],
    "Own end-to-end flows in a keyboard-first productivity app."),
  match("Product Designer, Payments", "Wise", 89, "London, UK", "hybrid", "£75k – £92k", 1,
    [{ kind: "good", text: "Fintech, like 3 of your last 4 roles" }, { kind: "warn", text: "Hybrid, 2 days in office" }],
    "Design cross-border payment flows."),
  match("Senior UX Designer", "Moniepoint", 86, "Lagos, Nigeria", "hybrid", null, 2,
    [{ kind: "good", text: "Senior level matches your 7 years" }, { kind: "warn", text: "Salary isn't listed" }],
    "Lead research and UX for merchant banking tools."),
  match("Product Designer", "Mercury", 81, "Remote (US)", "remote", "$140k – $170k", 3,
    [{ kind: "good", text: "Salary well above your floor" }, { kind: "warn", text: "US time zones only" }],
    "Banking for startups."),
  match("Brand & Product Designer", "Arc", 74, "New York, US", "in_office", "$150k – $190k", 4,
    [{ kind: "bad", text: "In office, New York only" }],
    "Shape the look and feel of a browser."),
  match("UX Designer", "Andela", 71, "Remote (Africa)", "remote", "$60k – $75k", 5,
    [{ kind: "bad", text: "Top of range is below your $90k floor" }],
    "Design talent-matching tools."),
  match("Lead Designer", "Chipper Cash", 68, "Remote", "remote", null, 6,
    [{ kind: "warn", text: "Lead role; asks for people management" }],
    "Build and lead a team of four designers."),
];

interface Session {
  enabled: boolean;
  rules: Rules;
  decisions: Partial<Record<string, MatchStatus>>;
}

const DEFAULT_SESSION: Session = {
  enabled: true,
  rules: {
    mode: "review",
    autoThreshold: 85,
    dailyLimit: 15,
    resumeId: "res_01",
    targets: {
      titles: ["Product Designer", "Senior Product Designer", "UX Designer"],
      locations: ["Remote", "London, UK", "Lagos, Nigeria"],
      arrangements: ["remote", "hybrid"],
      seniority: ["mid", "senior"],
      salaryFloor: 90000,
      currency: "USD",
      postedWithinDays: 14,
      needsSponsorship: true,
      excludeCompanies: [],
      excludeKeywords: [],
    },
  },
  decisions: {},
};

interface DemoStore {
  sessions: Record<string, Session>;
  updateSession: (userId: string, update: (session: Session) => Session) => void;
}

const sessionKey = (userId: string) => `user:${userId}`;

export const useDemoStore = create<DemoStore>()(persist(
  (set) => ({
    sessions: {},
    updateSession: (userId, update) => set(({ sessions }) => {
      const key = sessionKey(userId);
      return { sessions: { ...sessions, [key]: update(sessions[key] ?? DEFAULT_SESSION) } };
    }),
  }),
  {
    name: "iris-autopilot-preview",
    partialize: (state) => ({ sessions: state.sessions }),
    storage: createJSONStorage(() => ({
      getItem: (key) => {
        try { return sessionStorage.getItem(key); } catch { return null; }
      },
      setItem: (key, value) => {
        try { sessionStorage.setItem(key, value); } catch { /* Keep the in-memory session when storage is unavailable. */ }
      },
      removeItem: (key) => {
        try { sessionStorage.removeItem(key); } catch { /* Storage is unavailable. */ }
      },
    })),
  },
));

export function useDemoSession(userId: string) {
  return useDemoStore((state) => state.sessions[sessionKey(userId)] ?? DEFAULT_SESSION);
}
