// The iris-api contract, same endpoints and shapes as iris-client/src/services/*.ts.
// In the lab, VITE_API_URL is unset and requests go to the fake API at /__mock.
export const API = (import.meta.env.VITE_API_URL as string | undefined) ?? "/__mock";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function call<T = any>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  const res = await fetch(API + path, {
    credentials: "include",
    ...rest,
    ...(json !== undefined ? { body: JSON.stringify(json), headers: { "Content-Type": "application/json" } } : {}),
  });
  const body = await res.json().catch(() => ({}));
  if (res.status > 299) throw new ApiError(res.status, body.error ?? "Something went wrong");
  return body;
}

// ---------- types
export interface User {
  id: string; isAdmin: boolean; firstName: string; lastName: string; email: string;
  isOnboardingComplete: boolean; isResumeOnboardingComplete: boolean; createdAt: string;
}
export interface Resume {
  id: string; displayName?: string; fileName: string; fileSize: number; isActive: boolean; createdAt: string; updatedAt: string;
}
export type AppStatus = "started" | "queued" | "processing" | "applied" | "failed" | "blocked" | "cancelled" | "halted";
export type ResponseStatus = "none" | "rejected" | "interviewing" | "ghosted" | "offer" | "offer_accepted";
export interface JobApplication {
  id: string; url: string; jobTitle: string; companyName: string; status: AppStatus;
  hasApplicationData: boolean; appliedUsingExtension: boolean; responseStatus: ResponseStatus;
  failureReason?: string; cancellationReason?: string; haltReason?: string;
  appliedAt?: string; createdAt: string; updatedAt: string;
  /** Proposed: where the role is based ("Remote", "London, United Kingdom"). Not in iris-api yet. */
  locations?: string[];
}
export interface Page<T> { total: number; page: number; limit: number; data: T[] }
export interface CoverLetter {
  id: string; companyName: string; jobTitle: string; jobDescription: string; coverLetterPreview: string;
  coverLetter?: string; url: string; resumeId: string; status: "processing" | "ready" | "failed"; createdAt: string;
}
export interface DiscoveredJob {
  title: string; url: string; companyName: string; datePosted: string; applied: boolean;
  /** Proposed: the pay on the posting, ready to show. Null when it isn't listed. */ salary?: string | null;
}
/** Proposed: a running application you can watch and step into. The picture itself comes from the existing `/jobs/:id/live-view`. */
export interface LiveSession {
  state: "filling" | "review" | "sent"; control: "iris" | "you"; askFirst: boolean; current: number; sendIn: number | null;
  notes: { text: string; at: string }[]; fields: { label: string; value: string; by: "iris" | "you" | null; long: boolean }[];
}
export type LiveAction = { action: "take" | "return" | "send" } | { action: "ask"; on: boolean } | { action: "note"; text: string } | { action: "field"; index: number; value: string };
export interface SearchEntry { searchQuery: string; location: string; dateCutoff: string | null; requestedAt: string }
export interface Profile {
  id?: string; firstName: string; lastName: string; email: string; phone: string; address: string; city: string;
  state: string; zip: string; countryOfResidence: string; isVeteran: boolean; countriesOfCitizenship: string[];
  gender: string; dateOfBirth: string; salaryMin?: number | null; salaryMax?: number | null; salaryCurrency?: string;
  ethnicity?: string; isOpenToRelocating: boolean | null; noticePeriodDays: number | null;
  preferredWorkingArrangement: Array<"remote" | "hybrid" | "in_office">;
  languageProficiencies: { language: string; proficiency: string }[]; linkedinUrl: string; portfolioLink?: string | null;
}
export interface Issue {
  id: string; title: string; type: "bug" | "feature_request"; summary: string; contentText: string; isResolved: boolean;
  upvoteCount: number; userUpvoted: boolean; commentCount: number; createdAt: string; updatedAt: string;
}
export interface IssueDetail extends Omit<Issue, "commentCount"> {
  ownerEmail: string; isUserOwner: boolean; isOwnerAdmin: boolean;
  jobApplication?: { id: string; title: string; companyName: string; url: string; status?: string };
}
export interface IssueComment {
  id: string; commentText: string; ownerEmail: string; isOwnerAdmin: boolean; isUserOwner: boolean;
  upvoteCount: number; userUpvoted: boolean; createdAt: string;
}
export interface ApplicationData {
  questions: { question: string; answer: string; is_optional: boolean }[];
  cover_letter: string | null;
  resume: { id: string; displayName?: string; fileName: string; fileSize: number };
}
export interface UserAction {
  id: number; user_action_type: string; action_details: string;
  layout: { field_name: string; description: string | null; component: string | null; options: string[] | null }[];
}
export interface CostRecord {
  id: string; type: string; model: string; input_tokens: number; output_tokens: number; total_cost: number; created_at: string;
  user: { id: string; name: string; email: string }; job_application?: { id: string; title: string; company_name: string };
}

// ---------- proposed (lab mock only; not in iris-api yet)
export type Arrangement = "remote" | "hybrid" | "in_office";
export type Seniority = "junior" | "mid" | "senior" | "lead";
export interface Autopilot {
  enabled: boolean; mode: "review" | "auto"; autoThreshold: number; dailyLimit: number; todayCount: number;
  nextRunAt: string | null; lastRunAt: string | null; resumeId: string | null;
  /** Proposed: pick the resume that fits each role best instead of always sending the default. */
  pickBestResume: boolean;
  /** Proposed: don't apply when no resume covers what the role asks for (it stays in Matches with the gap). */
  skipOnResumeGap: boolean;
  /** Proposed: email a summary when a session finishes, always or only when something is waiting on you. */
  emailWhen: "always" | "needed" | "off";
  targets: {
    titles: string[]; locations: string[]; arrangements: Arrangement[]; seniority: Seniority[];
    /** The salary range. `salaryMax` is proposed; either end can be empty. */
    salaryFloor: number | null; salaryMax: number | null; currency: string; postedWithinDays: number; needsSponsorship: boolean;
    excludeCompanies: string[]; excludeKeywords: string[];
  };
}
export interface Match {
  id: string; title: string; companyName: string; url: string; location: string; arrangement: Arrangement;
  salary: string | null; postedAt: string; foundAt: string; fit: number; summary: string;
  reasons: { kind: "good" | "warn" | "bad"; text: string }[]; status: "new" | "approved" | "skipped";
  /** Proposed: the resume Iris would send, why, and what the role asks for that no resume covers. */
  resumeId?: string | null; resumeWhy?: string; resumeGap?: string;
}
export interface Answer {
  id: string; category: string; question: string; answer: string | null; source: "you" | "profile" | "iris";
  usedCount: number; lastUsedAt: string | null; generated?: boolean; askedBy?: string;
}

export type MailKind = "interview" | "reply" | "offer" | "rejection" | "received" | "assessment";
export interface MailMessage {
  id: string; jobId?: string; companyName: string; jobTitle?: string; url?: string; kind: MailKind;
  from: { name: string; email: string }; subject: string; snippet: string; body: string; receivedAt: string;
  effect: string; reviewed: boolean; needsReply?: boolean; wrong?: boolean;
}
export interface Inbox {
  connection: { provider: "gmail" | "outlook"; email: string; connectedAt: string; lastSyncAt: string; scanned: number; matched: number } | null;
  messages: MailMessage[];
}
export interface Connections {
  calendar: { provider: "google" | "outlook"; email: string; connectedAt: string; addInterviews: boolean } | null;
}
export interface Interview {
  id: string; jobId?: string; companyName: string; jobTitle: string; url?: string; stage: string; startsAt: string; durationMins: number;
  format: "video" | "phone" | "onsite"; location: string; interviewers: { name: string; title: string }[];
  source: "inbox" | "manual"; status: "scheduled" | "done" | "cancelled"; outcome: "passed" | "rejected" | "waiting" | null; notes: string;
}
export interface Prep { about: string; claims: string[]; questions: string[] }
export type PlanId = "free" | "pro" | "max";
export interface Billing {
  plan: PlanId; interval: "month" | "year"; status: "active"; cancelAtPeriodEnd: boolean; renewsAt: string | null;
  usage: { used: number; limit: number; periodStart: string; periodEnd: string };
  card: { brand: string; last4: string; exp: string } | null;
  invoices: { id: string; date: string; amount: number; currency: string; status: "paid"; description: string }[];
}

const qs = (o: Record<string, string | number | undefined | null>) =>
  new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => [k, String(v)])).toString();

// ---------- calls
export const api = {
  me: () => call<{ data: User }>("/me").then((r) => r.data),
  login: (b: { email: string; password: string }) => call("/login", { method: "POST", json: b }),
  /** Proposed: Google sign-in. In production this is a redirect to Google; the account comes back with the name and email on it. */
  google: (intent: "signup" | "login") => call("/auth/google", { method: "POST", json: { intent } }),
  signup: (b: { firstName: string; lastName: string; email: string; password: string }) => call("/signup", { method: "POST", json: b }),
  labData: () => call<{ data: "filled" | "empty" | "loading" }>("/lab-data"),
  setLabData: (data: "filled" | "empty") => call<{ data: "filled" | "empty" | "loading" }>("/lab-data", { method: "POST", json: { data } }),
  logout: () => call("/logout", { method: "POST" }),
  /** Lab only: signs in as the demo account (Ada), fully onboarded. */
  demoLogin: () => call("/demo-login", { method: "POST" }),
  resetPassword: (b: { password: string; newPassword: string }) => call("/reset-password", { method: "POST", json: b }),

  resumes: () => call<{ data: Resume[] }>("/resumes").then((r) => r.data ?? []),
  uploadResume: (file: File, processResume = true) => {
    const fd = new FormData(); fd.append("file", file); fd.append("processResume", String(processResume));
    return call<{ data: Resume }>("/resumes", { method: "POST", body: fd }).then((r) => r.data);
  },
  activateResume: (id: string) => call(`/resumes/${id}/activate`, { method: "PUT" }),
  renameResume: (id: string, displayName: string) => call(`/resumes/${id}/display-name`, { method: "PUT", json: { displayName } }),
  deleteResume: (id: string) => call(`/resumes/${id}`, { method: "DELETE" }),

  profile: () => call<{ data: Profile }>("/jobapplicationprofile").then((r) => r.data),
  saveProfile: (p: Profile) => call("/jobapplicationprofile", { method: "POST", json: p }),
  patchProfile: (p: Partial<Profile>) => call("/jobapplicationprofile", { method: "PATCH", json: p }),

  jobs: (p: { page: number; limit: number; search?: string; status?: AppStatus; responseStatus?: ResponseStatus }) =>
    call<{ data: Page<JobApplication> }>(`/jobs?${qs({ page: p.page, limit: p.limit, search: p.search, status: p.status, response_status: p.responseStatus })}`).then((r) => r.data),
  /** `resumeId` "auto" (proposed `pickBestResume`): Iris compares the posting with every resume and sends the closest. */
  apply: (url: string, resumeId?: string, posting?: { jobTitle?: string; companyName?: string; jobDescription?: string }) =>
    call("/jobs/apply", { method: "POST", json: { url, resumeId: resumeId === "auto" ? undefined : resumeId, pickBestResume: resumeId === "auto", ...posting } }),
  patchJob: (id: string, b: { responseStatus?: ResponseStatus }) => call(`/jobs/${id}`, { method: "PATCH", json: b }),
  cancelJob: (id: string, reason?: string) => call(`/jobs/${id}/cancel`, { method: "POST", json: { reason: reason || null } }),
  retryJob: (id: string) => call(`/jobs/${id}/retry-application`, { method: "POST", json: {} }),
  deleteJob: (id: string) => call(`/jobs/${id}`, { method: "DELETE" }),
  applicationData: (id: string) => call<{ data: ApplicationData }>(`/jobs/${id}/application-data`).then((r) => r.data),
  liveView: (id: string) => call<{ data: { url: string } }>(`/jobs/${id}/live-view`).then((r) => r.data),
  live: (id: string) => call<{ data: LiveSession }>(`/jobs/${id}/live`).then((r) => r.data),
  liveAct: (id: string, b: LiveAction) => call<{ data: LiveSession }>(`/jobs/${id}/live`, { method: "POST", json: b }).then((r) => r.data),
  userAction: (id: string) => call<UserAction>(`/jobs/${id}/user-action`),
  submitUserAction: (id: string, actionId: number, values: { field_name: string; value: string }[]) =>
    call(`/jobs/${id}/user-action/submit`, { method: "POST", json: { user_action_id: actionId, values } }),

  search: (b: { searchQuery: string; location: string; dateCutoff: string | null; salaryMin?: number | null; salaryMax?: number | null; currency?: string }) =>
    call<{ jobs: DiscoveredJob[] }>("/jobs/search", { method: "POST", json: b }).then((r) => r.jobs ?? []),
  searchHistory: () => call<{ data: SearchEntry[] }>("/jobs/search/history").then((r) => r.data ?? []),

  letters: (p: { page: number; limit: number; search?: string }) =>
    call<{ data: Page<CoverLetter> }>(`/coverletter?${qs(p)}`).then((r) => r.data),
  letter: (id: string) => call<CoverLetter>(`/coverletter/${id}`),
  createLetter: (b: { companyName: string; jobTitle: string; jobDescription: string; url: string; resumeId?: string }) =>
    call("/coverletter", { method: "POST", json: b }),

  issues: (p: { page: number; limit: number; search?: string; type?: string; resolved?: boolean | null; sort?: string }) =>
    call<{ data: Page<Issue> }>(`/issues?${qs({ ...p, resolved: p.resolved === null ? undefined : p.resolved === undefined ? undefined : String(p.resolved) })}`).then((r) => r.data),
  issue: (id: string) => call<IssueDetail>(`/issue/${id}`),
  comments: (id: string) => call<{ data: Page<IssueComment> }>(`/issue/${id}/comments?page=1&limit=50`).then((r) => r.data),
  comment: (id: string, text: string) => call(`/issue/${id}/comments`, { method: "POST", json: { commentText: text, commentJson: JSON.stringify(blocks(text)) } }),
  upvote: (id: string, on: boolean) => call(`/issue/${id}/upvote`, { method: on ? "POST" : "DELETE" }),
  createIssue: (b: { title: string; type: "bug" | "feature_request"; text: string; jobApplicationId?: string }) =>
    call("/issue", { method: "POST", json: { title: b.title, type: b.type, jobApplicationId: b.jobApplicationId, contentText: b.text, contentJson: JSON.stringify(blocks(b.text)) } }),

  autopilot: () => call<{ data: Autopilot }>("/autopilot").then((r) => r.data),
  patchAutopilot: (b: Partial<Omit<Autopilot, "targets">> & { targets?: Partial<Autopilot["targets"]> }) =>
    call<{ data: Autopilot }>("/autopilot", { method: "PATCH", json: b }).then((r) => r.data),
  matches: () => call<{ data: Match[] }>("/matches").then((r) => r.data ?? []),
  /** Proposed: send a different resume for this match. */
  patchMatch: (id: string, b: { resumeId: string }) => call(`/matches/${id}`, { method: "PATCH", json: b }),
  decideMatch: (id: string, action: "approve" | "skip" | "undo") => call(`/matches/${id}/${action}`, { method: "POST", json: {} }),
  answers: () => call<{ data: Answer[] }>("/answers").then((r) => r.data ?? []),
  addAnswer: (b: { category: string; question: string; answer: string }) => call("/answers", { method: "POST", json: b }),
  /** Proposed: reword an answer (or build one from short notes) without adding facts. */
  improveAnswer: (b: { question: string; answer?: string; points?: string[]; style: "clearer" | "shorter" | "formal" }) =>
    call<{ data: { answer: string; tip: string | null } }>("/answers/improve", { method: "POST", json: b }).then((r) => r.data),
  saveAnswer: (id: string, answer: string) => call(`/answers/${id}`, { method: "PATCH", json: { answer } }),
  deleteAnswer: (id: string) => call(`/answers/${id}`, { method: "DELETE" }),

  connections: () => call<{ data: Connections }>("/connections").then((r) => r.data),
  connectCalendar: (provider: "google" | "outlook") => call<{ data: Connections }>("/connections/calendar", { method: "POST", json: { provider } }).then((r) => r.data),
  patchCalendar: (b: { addInterviews: boolean }) => call<{ data: Connections }>("/connections/calendar", { method: "PATCH", json: b }).then((r) => r.data),
  disconnectCalendar: () => call<{ data: Connections }>("/connections/calendar", { method: "DELETE" }).then((r) => r.data),
  inbox: () => call<{ data: Inbox }>("/inbox").then((r) => r.data),
  connectInbox: (provider: "gmail" | "outlook") => call<{ data: Inbox }>("/inbox/connect", { method: "POST", json: { provider } }).then((r) => r.data),
  disconnectInbox: () => call("/inbox/disconnect", { method: "POST", json: {} }),
  syncInbox: () => call<{ data: Inbox }>("/inbox/sync", { method: "POST", json: {} }).then((r) => r.data),
  deleteMail: (id: string) => call(`/inbox/${id}`, { method: "DELETE" }),
  deleteLetter: (id: string) => call(`/coverletter/${id}`, { method: "DELETE" }),
  patchMail: (id: string, b: Partial<Pick<MailMessage, "reviewed" | "wrong" | "needsReply">>) => call(`/inbox/${id}`, { method: "PATCH", json: b }),

  interviews: () => call<{ data: Interview[] }>("/interviews").then((r) => r.data ?? []),
  addInterview: (b: Partial<Interview>) => call("/interviews", { method: "POST", json: b }),
  patchInterview: (id: string, b: Partial<Interview>) => call(`/interviews/${id}`, { method: "PATCH", json: b }),
  deleteInterview: (id: string) => call(`/interviews/${id}`, { method: "DELETE" }),
  prep: (id: string) => call<{ data: Prep }>(`/interviews/${id}/prep`).then((r) => r.data),

  billing: () => call<{ data: Billing }>("/billing").then((r) => r.data),
  changePlan: (plan: PlanId, interval: "month" | "year") => call<{ data: Billing }>("/billing/change", { method: "POST", json: { plan, interval } }).then((r) => r.data),
  cancelPlan: () => call("/billing/cancel", { method: "POST", json: {} }),
  resumePlan: () => call("/billing/resume", { method: "POST", json: {} }),

  costs: (p: { page: number; limit: number }) =>
    call<{ data: CostRecord[]; total: number; total_accumulated_cost: number }>(`/cost?${qs(p)}`),
};

/** The API stores rich text as BlockNote JSON; plain paragraphs are enough here. */
function blocks(text: string) {
  return text.split(/\n{2,}/).map((p, i) => ({ id: `b${i}`, type: "paragraph", props: {}, content: [{ type: "text", text: p, styles: {} }], children: [] }));
}
