import { apiFetch } from "./api";
import z from "zod";

export const jobApplicationSchema = z.object({
  jobUrl: z.url(),
});

export interface FetchAllJobApplicationsResponse {
  total: number;
  page: number;
  limit: number;
  data: JobApplication[];
}

export interface JobApplication {
  id: string;
  url: string;
  jobTitle: string;
  companyName: string;
  companyDomain?: string;
  status:
    | "pending"
    | "started"
    | "queued"
    | "processing"
    | "applied"
    | "failed"
    | "blocked"
    | "cancelled"
    | "halted";
  hasApplicationData: boolean;
  appliedUsingExtension: boolean;
  responseStatus: ResponseStatus;
  failureReason?: string;
  cancellationReason?: string;
  haltReason?: string;
  appliedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type ResponseStatus = "none" | "rejected" | "interviewing" | "ghosted" | "offer" | "offer_accepted";

export async function applyToJob(
  data: z.infer<typeof jobApplicationSchema> & { resumeId?: string },
) {
  return apiFetch("/jobs/apply", {
    method: "POST",
    body: JSON.stringify({ url: data.jobUrl, resumeId: data.resumeId }),
    headers: { "Content-Type": "application/json" },
    fallbackError: "Failed to apply to job",
  });
}

export async function fetchAllJobApplications(
  page: number,
  limit: number,
  search?: string,
  status?: JobApplication["status"],
  responseStatus?: ResponseStatus,
): Promise<FetchAllJobApplicationsResponse> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search) params.set("search", search);
  if (status) params.set("status", status);
  if (responseStatus) params.set("response_status", responseStatus);
  const res = await apiFetch(`/jobs?${params}`, {
    method: "GET",
    fallbackError: "Failed to fetch job applications",
  });
  return res.data;
}

export async function patchJobApplication(
  id: string,
  data: { responseStatus?: ResponseStatus; resumeId?: string },
): Promise<void> {
  await apiFetch(`/jobs/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    fallbackError: "Failed to update job application",
  });
}

export async function retryJobApplication(id: string, resumeId?: string): Promise<void> {
  await apiFetch(`/jobs/${id}/retry-application`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(resumeId ? { resumeId } : {}),
    fallbackError: "Failed to retry job application",
  });
}

export async function deleteJobApplication(id: string): Promise<void> {
  await apiFetch(`/jobs/${id}`, {
    method: "DELETE",
    fallbackError: "Failed to delete job application",
  });
}

export interface UserActionLayoutItem {
  field_name: string;
  description: string | null;
  type: string | null;
  component: string | null;
  options: string[] | null;
}

export interface UserActionResponse {
  id: number;
  user_action_type: string;
  action_details: string;
  layout: UserActionLayoutItem[];
  workflow_id: string;
  signal_name: string;
  durable_pause: boolean;
}

export interface UserActionResultItem {
  field_name: string;
  value: string;
}

export async function fetchUserAction(jobApplicationId: string, signal?: AbortSignal): Promise<UserActionResponse> {
  return apiFetch(`/jobs/${jobApplicationId}/user-action`, {
    method: "GET",
    signal,
    fallbackError: "Failed to fetch user action",
  });
}

export async function submitUserAction(
  jobApplicationId: string,
  userActionId: number,
  values: UserActionResultItem[],
): Promise<void> {
  await apiFetch(`/jobs/${jobApplicationId}/user-action/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_action_id: userActionId, values }),
    fallbackError: "Failed to submit action",
  });
}

export async function fetchApplicationLiveView(jobApplicationId: string, signal?: AbortSignal): Promise<{ url: string }> {
  const response = await apiFetch(`/jobs/${jobApplicationId}/live-view`, {
    method: "GET",
    signal,
    fallbackError: "Failed to fetch browser view",
  });
  return response.data;
}

export interface ApplicationCompany {
  name: string;
  domain: string;
  description: string;
}

export interface JobApplicationDetails extends Pick<JobApplication, "jobTitle" | "companyName" | "status" | "url"> {
  company: ApplicationCompany | null;
  resume?: Pick<JobApplicationDataResume, "id" | "displayName" | "fileName">;
}

export async function fetchApplicationDetails(id: string, signal?: AbortSignal): Promise<JobApplicationDetails> {
  const response = await apiFetch(`/jobs/${id}/comprehensive`, {
    signal,
    fallbackError: "Failed to fetch job details",
  });
  const { company, resume, jobTitle, companyName, status, url } = response.data;
  return { company: company ?? null, resume, jobTitle, companyName, status, url };
}

export interface JobApplicationQuestion {
  question: string;
  answer: string;
  is_optional: boolean;
}

export interface JobApplicationDataResume {
  id: string;
  displayName?: string;
  fileName: string;
  fileSize: number;
}

export interface JobApplicationDataResponse {
  questions: JobApplicationQuestion[];
  cover_letter: string | null;
  resume: JobApplicationDataResume;
}

export async function fetchJobApplicationData(id: string): Promise<JobApplicationDataResponse> {
  const res = await apiFetch(`/jobs/${id}/application-data`, {
    method: "GET",
    fallbackError: "Failed to fetch application data",
  });
  return res.data;
}

export async function cancelJobApplication(id: string, reason?: string): Promise<void> {
  await apiFetch(`/jobs/${id}/cancel`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason: reason || null }),
    fallbackError: "Failed to cancel job application",
  });
}

export async function sendWorkflowSignal(workflowId: string, signalName: string, payload: unknown): Promise<void> {
  await apiFetch("/workflows/signal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      workflow_id: workflowId,
      signal_name: signalName,
      payload,
    }),
    fallbackError: "Failed to send workflow signal",
  });
}
