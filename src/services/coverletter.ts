import { apiFetch } from "./api";

export type CoverLetterStatus = "processing" | "ready" | "failed";

export interface CoverLetterListItem {
  id: string;
  companyName: string;
  companyDomain?: string;
  jobTitle: string;
  jobDescription: string;
  coverLetterPreview: string;
  url: string;
  resumeId: string;
  status: CoverLetterStatus;
  createdAt: string;
}

export interface FetchCoverLettersResponse {
  data: CoverLetterListItem[];
  total: number;
  page: number;
  limit: number;
}

export interface CoverLetterDetail
  extends Omit<CoverLetterListItem, "coverLetterPreview"> {
  coverLetter: string;
  resumeName?: string;
}

export interface CreateCoverLetterInput {
  companyName: string;
  jobTitle: string;
  jobDescription: string;
  url: string;
  resumeId?: string;
  resumeAutoSelect?: boolean;
}

// Generation runs in the background; the response only confirms it started.
// The finished letter arrives later via a COVER_LETTER_READY realtime event.
export interface CreateCoverLetterResponse {
  id: string;
  status: CoverLetterStatus;
}

export interface RegenerateCoverLetterInput {
  id: string;
  editInstructions?: string;
  ultraWrite?: boolean;
}

export async function fetchCoverLetters(
  page: number,
  limit: number,
  search?: string,
): Promise<FetchCoverLettersResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (search) params.set("search", search);
  const res = await apiFetch(`/coverletter?${params}`, {
    method: "GET",
    fallbackError: "Failed to fetch cover letters",
  });
  return res.data;
}

export async function fetchCoverLetter(id: string): Promise<CoverLetterDetail> {
  return apiFetch(`/coverletter/${id}`, {
    method: "GET",
    fallbackError: "Failed to fetch cover letter",
  });
}

export async function createCoverLetter(
  data: CreateCoverLetterInput,
): Promise<CreateCoverLetterResponse> {
  return apiFetch("/coverletter", {
    method: "POST",
    body: JSON.stringify(data),
    headers: { "Content-Type": "application/json" },
    fallbackError: "Failed to create cover letter",
  });
}

export async function regenerateCoverLetter(
  data: RegenerateCoverLetterInput,
): Promise<CreateCoverLetterResponse> {
  return apiFetch("/coverletter/regenerate", {
    method: "POST",
    body: JSON.stringify(data),
    headers: { "Content-Type": "application/json" },
    fallbackError: "Failed to regenerate cover letter",
  });
}

export async function updateCoverLetter(id: string, coverLetter: string): Promise<void> {
  await apiFetch(`/coverletter/${id}`, {
    method: "PUT",
    body: JSON.stringify({ coverLetter }),
    headers: { "Content-Type": "application/json" },
    fallbackError: "Failed to save cover letter",
  });
}
