import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "./api";

export const MAX_DAILY_LIMIT = 10;
export const MAX_MONITORED_COMPANIES = 10;

export interface MonitoredCompany {
  name: string;
  domain: string;
}

export interface CompanyLookup {
  id?: string;
  status: "pending" | "complete" | "failed";
  companies?: MonitoredCompany[];
}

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

export interface SalaryRange {
  currency: string;
  min: number | null;
  max: number | null;
}

export interface Rules {
  mode: "review" | "auto";
  autoThreshold: number;
  dailyLimit: number;
  resumeId: string | null;
  resumeAutoSelect: boolean;
  targets: {
    titles: string[];
    locations: string[];
    arrangements: (typeof ARRANGEMENTS)[number]["value"][];
    seniority: (typeof SENIORITY)[number]["value"][];
    salaryRanges: SalaryRange[];
    postedWithinDays: number;
    needsSponsorship: boolean;
    excludeCompanies: string[];
    excludeKeywords: string[];
    monitoredCompanies: MonitoredCompany[];
  };
}

export interface Recurrence {
  weekdays: number[];
  localTime: string;
  timeZone: string;
}

export interface AutopilotConfiguration {
  rules: Rules;
  recurrence: Recurrence;
}

export interface AutopilotMatch {
  id: string;
  title: string;
  companyName: string;
  url: string;
  datePosted?: string;
  fitScore: number;
  reasons: string[];
}

export interface AutopilotState extends AutopilotConfiguration {
  schedule: {
    paused: boolean;
    configured: boolean;
    pending: boolean;
    nextSearch: string | null;
  };
  latestRun: {
    id: string;
    status: "processing" | "completed" | "failed";
    scheduledAt: string;
    finishedAt: string | null;
    matches: AutopilotMatch[];
  } | null;
}

type AutopilotResponse = Omit<AutopilotState, "rules"> & {
  rules: Omit<Rules, "targets"> & {
    targets: Omit<Rules["targets"], "salaryRanges"> & {
      salaryRanges?: SalaryRange[] | null;
      salaryFloor?: number | null;
      currency?: string;
    };
  };
};

function readState(state: AutopilotResponse): AutopilotState {
  const { rules, recurrence } = state;
  const { salaryRanges, salaryFloor, currency, ...targets } = rules.targets;
  return {
    ...state,
    rules: {
      ...rules,
      resumeAutoSelect: rules.resumeAutoSelect ?? false,
      targets: {
        ...targets,
        titles: targets.titles ?? [],
        locations: targets.locations ?? [],
        arrangements: targets.arrangements ?? [],
        seniority: targets.seniority ?? [],
        salaryRanges: salaryRanges ?? (salaryFloor != null && currency
          ? [{ currency, min: salaryFloor, max: null }]
          : []),
        excludeCompanies: targets.excludeCompanies ?? [],
        excludeKeywords: targets.excludeKeywords ?? [],
        monitoredCompanies: targets.monitoredCompanies ?? [],
      },
    },
    recurrence: {
      ...recurrence,
      timeZone: recurrence.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    },
    latestRun: state.latestRun && { ...state.latestRun, matches: state.latestRun.matches ?? [] },
  };
}

export const autopilotKey = (userId: string) => ["autopilot", userId] as const;

export function useAutopilot(userId: string) {
  return useQuery({
    queryKey: autopilotKey(userId),
    queryFn: async ({ signal }) => readState(await apiFetch("/autopilot", { signal, fallbackError: "Failed to load Autopilot" })),
    refetchInterval: ({ state }) => {
      if (state.data?.schedule.pending || state.data?.latestRun?.status === "processing") return 3000;
      return state.data?.schedule.paused === false ? 30000 : false;
    },
  });
}

export async function saveAutopilot(input: AutopilotConfiguration): Promise<AutopilotState> {
  const { rules } = input;
  const salaryRanges = rules.targets.salaryRanges.flatMap(({ currency, min, max }) => {
    if (min === null && max === null) return [];
    return min !== null && max !== null && min > max
      ? [{ currency, min: max, max: min }]
      : [{ currency, min, max }];
  });
  return readState(await apiFetch("/autopilot", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, rules: { ...rules, targets: { ...rules.targets, salaryRanges } } }),
    fallbackError: "Failed to save Autopilot settings",
  }));
}

export async function setAutopilotPaused(paused: boolean): Promise<AutopilotState> {
  return readState(await apiFetch("/autopilot/schedule", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paused }),
    fallbackError: "Failed to change the Autopilot schedule",
  }));
}

export function companySuggestions(query: string, signal: AbortSignal): Promise<{ companies: MonitoredCompany[]; website: string }> {
  return apiFetch(`/autopilot/company-suggestions?includeWebsite=1&q=${encodeURIComponent(query)}`, {
    signal, fallbackError: "Company suggestions are unavailable",
  });
}

export function startCompanyLookup(query: string): Promise<CompanyLookup> {
  return apiFetch("/autopilot/company-lookups", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
    fallbackError: "Company lookup is unavailable",
  });
}

export function companyLookupStatus(id: string, signal: AbortSignal): Promise<CompanyLookup> {
  return apiFetch(`/autopilot/company-lookups/${encodeURIComponent(id)}`, {
    signal, fallbackError: "Company lookup is unavailable",
  });
}
