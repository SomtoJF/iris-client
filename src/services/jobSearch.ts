import { apiFetch } from "./api";

export interface DiscoveredJob {
  title: string;
  url: string;
  companyName: string;
  companyDomain?: string;
  locationUnverified?: boolean;
  datePosted: string;
  applied: boolean;
}

export type JobSearchRunStatus = "processing" | "completed" | "failed";

export interface JobSearchResponse {
  runId: string;
  status: JobSearchRunStatus;
  searchQuery: string;
  location: string;
  dateCutoff: string | null;
  jobs: DiscoveredJob[];
}

export interface JobSearchHistoryEntry {
  searchQuery: string;
  location: string;
  dateCutoff: string | null;
  requestedAt: string;
}

export async function searchJobs(body: {
  searchQuery: string;
  location: string;
  dateCutoff: string | null;
}): Promise<JobSearchResponse> {
  const res = (await apiFetch("/jobs/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    fallbackError: "Job search failed",
  })) as JobSearchResponse;
  return res;
}

export async function fetchJobSearchHistory(): Promise<JobSearchHistoryEntry[]> {
  const res = (await apiFetch("/jobs/search/history", {
    method: "GET",
    fallbackError: "Failed to load search history",
  })) as { data?: JobSearchHistoryEntry[] };
  return res.data ?? [];
}

export async function fetchLatestJobSearchRun(signal?: AbortSignal): Promise<JobSearchResponse | null> {
  return (await apiFetch("/jobs/search/runs/latest", {
    signal,
    fallbackError: "Failed to load job search",
  })) as JobSearchResponse | null;
}
