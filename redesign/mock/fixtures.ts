// Realistic seed data for the "filled" state. Shapes mirror iris-client/src/services/*.ts.

const now = Date.now();
const daysAgo = (d: number, h = 0) => new Date(now - d * 864e5 - h * 36e5).toISOString();

export const baseUser = {
  id: "usr_01",
  isAdmin: true,
  firstName: "Ada",
  lastName: "Okafor",
  email: "ada.okafor@example.com",
  createdAt: daysAgo(40),
  updatedAt: daysAgo(1),
  deletedAt: null,
};

export const resumes = [
  {
    id: "res_01",
    displayName: "Product Design — 2026",
    fileName: "ada-okafor-product-design.pdf",
    fileSize: 184_320,
    fileKey: "resumes/res_01.pdf",
    isActive: true,
    createdAt: daysAgo(38),
    updatedAt: daysAgo(3),
  },
  {
    id: "res_02",
    displayName: "UX Research focus",
    fileName: "ada-okafor-ux-research.pdf",
    fileSize: 156_100,
    fileKey: "resumes/res_02.pdf",
    isActive: false,
    createdAt: daysAgo(21),
    updatedAt: daysAgo(21),
  },
  {
    id: "res_03",
    fileName: "resume-old-v3.docx",
    fileSize: 98_304,
    fileKey: "resumes/res_03.docx",
    isActive: false,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(60),
  },
];


// Where each company actually posts jobs: their own careers page or the job board they use.
const JOB_SITES: Record<string, string> = {
  Linear: "https://jobs.ashbyhq.com/linear", Notion: "https://jobs.ashbyhq.com/notion", Vercel: "https://vercel.com/careers",
  Stripe: "https://stripe.com/jobs/listing", Figma: "https://boards.greenhouse.io/figma/jobs", Paystack: "https://paystack.com/careers",
  Flutterwave: "https://flutterwave.com/us/careers", Airbnb: "https://careers.airbnb.com/positions", Monzo: "https://monzo.com/careers",
  Canva: "https://www.lifeatcanva.com/en/jobs", Spotify: "https://www.lifeatspotify.com/jobs", Revolut: "https://www.revolut.com/careers/position",
  Duolingo: "https://careers.duolingo.com/jobs", GitHub: "https://boards.greenhouse.io/github/jobs", Kuda: "https://jobs.lever.co/kuda",
  Raycast: "https://www.raycast.com/careers", Moniepoint: "https://moniepoint.com/careers", Wise: "https://wise.jobs/job",
  Arc: "https://jobs.ashbyhq.com/arc", Mercury: "https://mercury.com/jobs", Andela: "https://andela.com/careers", "Chipper Cash": "https://jobs.lever.co/chippercash",
};
const jobUrl = (company: string, slug: string | number) => `${JOB_SITES[company] ?? `https://jobs.example.com/${company.toLowerCase()}`}/${slug}`;

type Status = "started" | "queued" | "processing" | "applied" | "failed" | "blocked" | "cancelled" | "halted";
type Resp = "none" | "rejected" | "interviewing" | "ghosted" | "offer" | "offer_accepted";

const apps: Array<[string, string, Status, Resp, number, Partial<Record<string, unknown>>?]> = [
  ["Senior Product Designer", "Linear", "processing", "none", 0],
  ["Product Designer, Growth", "Notion", "queued", "none", 0],
  ["Design Engineer", "Vercel", "started", "none", 0],
  ["Senior Product Designer", "Stripe", "applied", "interviewing", 2, { hasApplicationData: true }],
  ["Product Designer", "Figma", "applied", "none", 3, { hasApplicationData: true }],
  ["UX Designer", "Paystack", "applied", "offer", 9, { hasApplicationData: true }],
  ["Product Designer II", "Flutterwave", "applied", "rejected", 12, { hasApplicationData: true }],
  ["Staff Designer", "Airbnb", "applied", "ghosted", 25, { hasApplicationData: true, appliedUsingExtension: true }],
  ["Senior UX Designer", "Monzo", "blocked", "none", 1],
  ["Product Designer", "Canva", "halted", "none", 1, { haltReason: "The application asked for a portfolio password we don't have." }],
  ["Visual Designer", "Spotify", "failed", "none", 4, { failureReason: "The job posting was closed before we could submit." }],
  ["Product Designer", "Revolut", "cancelled", "none", 6, { cancellationReason: "Changed my mind about relocating." }],
  ["Interaction Designer", "Duolingo", "applied", "offer_accepted", 30, { hasApplicationData: true }],
  ["Senior Designer, Platform", "GitHub", "applied", "none", 5, { hasApplicationData: true, appliedUsingExtension: true }],
  ["Lead Product Designer", "Kuda", "applied", "interviewing", 7, { hasApplicationData: true }],
];

const LOCATIONS: Record<string, string[]> = {
  Linear: ["Remote"],
  Notion: ["San Francisco, United States", "New York, United States", "Remote"],
  Vercel: ["Remote", "London, United Kingdom"],
  Stripe: ["London, United Kingdom", "Dublin, Ireland", "Remote"],
  Figma: ["London, United Kingdom"],
  Paystack: ["Lagos, Nigeria"],
  Flutterwave: ["Lagos, Nigeria", "Remote"],
  Airbnb: ["Remote"],
  Monzo: ["London, United Kingdom", "Manchester, United Kingdom", "Edinburgh, United Kingdom"],
  Canva: ["Sydney, Australia", "London, United Kingdom"],
  Spotify: ["Stockholm, Sweden", "London, United Kingdom"],
  Revolut: ["London, United Kingdom"],
  Duolingo: ["Remote", "New York, United States"],
  GitHub: ["Remote"],
  Kuda: ["Lagos, Nigeria", "London, United Kingdom"],
};

export const jobApplications = apps.map(([jobTitle, companyName, status, responseStatus, age, extra], i) => ({
  id: `job_${String(i + 1).padStart(2, "0")}`,
  url: jobUrl(companyName, 4810 + i),
  jobTitle,
  companyName,
  status,
  hasApplicationData: false,
  appliedUsingExtension: false,
  responseStatus,
  appliedAt: status === "applied" ? daysAgo(age, 2) : undefined,
  createdAt: daysAgo(age, 4),
  updatedAt: daysAgo(age),
  // Proposed: where the role is based, from the posting. Not in iris-api yet.
  locations: LOCATIONS[companyName] ?? ["Remote"],
  ...extra,
}));

const letterBody = (company: string, title: string) =>
  `Dear ${company} hiring team,\n\nI'm excited to apply for the ${title} role. Over the last six years I've shipped consumer and fintech products used by millions, most recently leading the redesign of a payments dashboard that cut support tickets by 32%.\n\nWhat draws me to ${company} is the care you put into craft and the speed you ship at. I'd bring a habit of prototyping early, testing with real users weekly, and working shoulder to shoulder with engineers.\n\nThank you for your time — I'd love to talk.\n\nBest,\nAda Okafor`;

export const coverLetters = [
  ["Stripe", "Senior Product Designer", "ready"],
  ["Linear", "Senior Product Designer", "ready"],
  ["Notion", "Product Designer, Growth", "processing"],
  ["Paystack", "UX Designer", "ready"],
  ["Spotify", "Visual Designer", "failed"],
].map(([companyName, jobTitle, status], i) => {
  const full = letterBody(companyName, jobTitle);
  return {
    id: `cl_${i + 1}`,
    companyName,
    jobTitle,
    jobDescription: `We're looking for a ${jobTitle} to own end-to-end product experiences across web and mobile.`,
    coverLetterPreview: status === "ready" ? full.slice(0, 180) + "…" : "",
    coverLetter: status === "ready" ? full : "",
    url: jobUrl(companyName, 4900 + i),
    resumeId: "res_01",
    status,
    createdAt: daysAgo(i * 2 + 1),
  };
});

// Proposed: the salary from the posting (low, high, currency). Not every posting lists one.
const PAY: Record<string, [number, number, string]> = {
  Linear: [130000, 165000, "USD"], Raycast: [95000, 120000, "EUR"], Vercel: [140000, 180000, "USD"], Wise: [75000, 92000, "GBP"],
  Arc: [150000, 190000, "USD"], Stripe: [90000, 125000, "GBP"], Mercury: [140000, 170000, "USD"], Andela: [60000, 75000, "USD"],
};
const SIGN: Record<string, string> = { USD: "$", EUR: "€", GBP: "£" };
const payText = (p?: [number, number, string]) => (p ? `${SIGN[p[2]]}${p[0] / 1000}k – ${SIGN[p[2]]}${p[1] / 1000}k` : null);
export const discoveredJobs = [
  ["Senior Product Designer", "Linear", 1, false],
  ["Product Designer", "Raycast", 1, false],
  ["Design Engineer", "Vercel", 2, true],
  ["Senior UX Designer", "Moniepoint", 2, false],
  ["Product Designer, Payments", "Wise", 3, false],
  ["Brand & Product Designer", "Arc", 4, false],
  ["Senior Product Designer", "Stripe", 5, true],
  ["Product Designer", "Mercury", 6, false],
  ["UX Designer", "Andela", 6, false],
  ["Lead Designer", "Chipper Cash", 7, false],
].map(([title, companyName, d, applied]) => ({
  title,
  pay: PAY[String(companyName)] ?? null,
  salary: payText(PAY[String(companyName)]),
  url: jobUrl(String(companyName), String(title).toLowerCase().replace(/\W+/g, "-")),
  companyName,
  datePosted: daysAgo(d as number),
  applied,
}));

export const searchHistory = [
  { searchQuery: "Senior Product Designer", location: "Remote", dateCutoff: null, requestedAt: daysAgo(0, 3) },
  { searchQuery: "UX Designer fintech", location: "Lagos, Nigeria", dateCutoff: daysAgo(7), requestedAt: daysAgo(2) },
  { searchQuery: "Design Engineer", location: "London, UK", dateCutoff: null, requestedAt: daysAgo(5) },
];

export const profile = {
  id: "jap_01",
  firstName: "Ada",
  lastName: "Okafor",
  email: "ada.okafor@example.com",
  phone: "+2348012345678",
  address: "12 Admiralty Way",
  city: "Lekki",
  state: "Lagos",
  zip: "106104",
  countryOfResidence: "NGA",
  isVeteran: false,
  countriesOfCitizenship: ["NGA"],
  gender: "female",
  dateOfBirth: "1994-05-12",
  salaryMin: 90000,
  salaryMax: 130000,
  salaryCurrency: "USD",
  ethnicity: "black",
  isOpenToRelocating: true,
  noticePeriodDays: 30,
  preferredWorkingArrangement: ["remote", "hybrid"],
  languageProficiencies: [
    { language: "English", proficiency: "native_bilingual" },
    { language: "French", proficiency: "limited_working" },
  ],
  linkedinUrl: "https://linkedin.com/in/ada-okafor",
  portfolioLink: "https://adaokafor.design",
};

const issueRows: Array<[string, "bug" | "feature_request", string, boolean, number, number]> = [
  ["Workday applications stall on the voluntary disclosure step", "bug", "Applications on Workday sites stop at the self-identification page and never finish.", false, 24, 6],
  ["Let me pick a different resume per job automatically", "feature_request", "Iris should choose the best-matching resume for each role.", false, 41, 9],
  ["Cover letter regenerate ignores my edit instructions", "bug", "When I add instructions the new letter looks identical to the old one.", true, 8, 3],
  ["Weekly email digest of application outcomes", "feature_request", "A Monday summary of what was applied, rejected and pending.", false, 17, 2],
  ["Greenhouse file upload fails for .docx resumes", "bug", "DOCX uploads error out, PDFs are fine.", false, 5, 1],
];

export const issues = issueRows.map(([title, type, summary, isResolved, upvoteCount, commentCount], i) => ({
  id: `iss_${i + 1}`,
  title,
  type,
  summary,
  contentText: summary + " Steps: open an application, watch the live view, it stops responding after about a minute.",
  isResolved,
  upvoteCount,
  userUpvoted: i % 2 === 0,
  commentCount,
  createdAt: daysAgo(i * 3 + 1),
  updatedAt: daysAgo(i),
}));

const blocks = (text: string) => [
  { id: "b1", type: "paragraph", props: { textColor: "default", backgroundColor: "default", textAlignment: "left" }, content: [{ type: "text", text, styles: {} }], children: [] },
];

export const issueDetail = (id: string) => {
  const it = issues.find((x) => x.id === id) ?? issues[0];
  return {
    id: it.id,
    title: it.title,
    type: it.type,
    jobApplicationId: "job_09",
    jobApplication: { id: "job_09", title: "Senior UX Designer", companyName: "Monzo", url: "https://monzo.com/careers/4818", status: "blocked" },
    contentJson: JSON.stringify(blocks(it.contentText)),
    contentText: it.contentText,
    summary: it.summary,
    isResolved: it.isResolved,
    ownerId: "usr_02",
    isUserOwner: false,
    isOwnerAdmin: false,
    ownerEmail: "tunde@example.com",
    upvoteCount: it.upvoteCount,
    userUpvoted: it.userUpvoted,
    createdAt: it.createdAt,
    updatedAt: it.updatedAt,
  };
};

export const issueComments = [
  ["Same here on two Workday roles this week.", "kemi@example.com", false],
  ["Thanks — we've reproduced it and a fix is in progress.", "somto@example.com", true],
  ["Confirmed fixed for me after the latest update!", "ada.okafor@example.com", false],
].map(([text, email, admin], i) => ({
  id: `cm_${i + 1}`,
  commentJson: JSON.stringify(blocks(text as string)),
  commentText: text,
  ownerId: `usr_${i + 2}`,
  isUserOwner: email === "ada.okafor@example.com",
  isOwnerAdmin: admin,
  ownerEmail: email,
  upvoteCount: 3 - i,
  userUpvoted: false,
  createdAt: daysAgo(3 - i),
  updatedAt: daysAgo(3 - i),
}));

export const costRecords = jobApplications.slice(0, 10).map((j, i) => ({
  id: `cost_${i + 1}`,
  type: i % 3 === 0 ? "cover_letter" : "job_application",
  user: { id: "usr_01", name: "Ada Okafor", email: "ada.okafor@example.com" },
  job_application: { id: j.id, title: j.jobTitle, company_name: j.companyName },
  model: i % 2 ? "claude-sonnet-5-5" : "claude-haiku-5-5",
  input_tokens: 12000 + i * 913,
  output_tokens: 1800 + i * 211,
  input_cost: 0.036 + i * 0.002,
  output_cost: 0.027 + i * 0.003,
  total_cost: 0.063 + i * 0.005,
  created_at: daysAgo(i),
  updated_at: daysAgo(i),
}));

export const applicationData = {
  // Every field on the form, in the order it asked, so you can see exactly what was sent.
  questions: [
    { question: "First name", answer: "Ada", is_optional: false },
    { question: "Last name", answer: "Okafor", is_optional: false },
    { question: "Email", answer: "ada.okafor@example.com", is_optional: false },
    { question: "Phone", answer: "+44 7700 900123", is_optional: false },
    { question: "Where are you based?", answer: "London, United Kingdom", is_optional: false },
    { question: "LinkedIn profile", answer: "linkedin.com/in/adaokafor", is_optional: true },
    { question: "Portfolio or website", answer: "adaokafor.design", is_optional: false },
    { question: "Resume", answer: "ada-okafor-product-design.pdf", is_optional: false },
    { question: "Current company", answer: "Moniepoint", is_optional: true },
    { question: "Are you authorized to work in the UK?", answer: "No, I would need visa sponsorship.", is_optional: false },
    { question: "Will you now or in the future require sponsorship?", answer: "Yes", is_optional: false },
    { question: "Notice period", answer: "4 weeks", is_optional: false },
    { question: "Expected salary", answer: "USD 110,000", is_optional: true },
    { question: "Why do you want to work here?", answer: "I admire the team's focus on craft and I've used the product daily for three years.", is_optional: false },
    { question: "Tell us about a project you're proud of.", answer: "I led the redesign of a payments dashboard used by 40,000 merchants. We cut support tickets by 32% in the first quarter by rebuilding the reconciliation flow around what merchants actually checked each morning.", is_optional: false },
    { question: "How did you hear about us?", answer: "LinkedIn", is_optional: true },
    { question: "Pronouns", answer: "", is_optional: true },
    { question: "Gender", answer: "Prefer not to say", is_optional: true },
  ],
  cover_letter: letterBody("Stripe", "Senior Product Designer"),
  resume: { id: "res_01", displayName: "Product Design — 2026", fileName: "ada-okafor-product-design.pdf", fileSize: 184_320 },
};

export const userAction = {
  id: 1,
  user_action_type: "missing_information",
  action_details: "Monzo is asking a question we couldn't answer from your profile.",
  layout: [
    { field_name: "Do you require visa sponsorship to work in the UK?", description: null, type: "string", component: "radio", options: ["Yes", "No"] },
    { field_name: "Earliest start date", description: "Format: DD/MM/YYYY", type: "string", component: "input", options: null },
  ],
  workflow_id: "wf_job_09",
  signal_name: "user-action",
  durable_pause: true,
};

// ---------- Proposed features (not in iris-api yet): autopilot rules, the match review queue, the answer bank.

export const autopilot = {
  enabled: true,
  mode: "review" as "review" | "auto",
  autoThreshold: 85,
  dailyLimit: 15,
  todayCount: 6,
  nextRunAt: new Date(now + 2 * 36e5).toISOString(),
  lastRunAt: daysAgo(0, 1),
  resumeId: "res_01",
  pickBestResume: true,
  skipOnResumeGap: true,
  emailWhen: "always" as "always" | "needed" | "off",
  targets: {
    titles: ["Product Designer", "Senior Product Designer", "UX Designer"],
    locations: ["Remote", "London, United Kingdom", "Lagos, Nigeria"],
    arrangements: ["remote", "hybrid"],
    seniority: ["mid", "senior"],
    salaryFloor: 90000,
    salaryMax: 160000,
    currency: "USD",
    postedWithinDays: 14,
    needsSponsorship: true,
    excludeCompanies: ["Meta", "Acme Corp (current employer)"],
    excludeKeywords: ["unpaid", "commission only", "crypto"],
  },
};
export const emptyAutopilot = {
  ...autopilot, enabled: false, todayCount: 0, lastRunAt: null, nextRunAt: null, resumeId: null, pickBestResume: true, skipOnResumeGap: false,
  targets: { titles: [], locations: [], arrangements: [], seniority: [], salaryFloor: null, salaryMax: null, currency: "USD", postedWithinDays: 14, needsSponsorship: false, excludeCompanies: [], excludeKeywords: [] },
};

type Reason = { kind: "good" | "warn" | "bad"; text: string };
/** Which resume Iris would send for each match, and why. Companies not listed get the default. */
const RESUME_PICK: Record<string, { resumeId: string | null; resumeWhy?: string; resumeGap?: string }> = {
  Raycast: { resumeId: "res_01", resumeWhy: "Leads with prototyping and design systems, the two things this role asks for first" },
  Wise: { resumeId: "res_01", resumeWhy: "Puts your payments work at the top" },
  Moniepoint: { resumeId: "res_02", resumeWhy: "The role is research-heavy; this version leads with your research work" },
  Andela: { resumeId: "res_02", resumeWhy: "Matches the user-research focus in the posting" },
  "Chipper Cash": { resumeId: "res_01", resumeWhy: "Closest fit, but still short of what's asked", resumeGap: "Asks for 2+ years managing designers. None of your resumes mention people management." },
};
const m = (title: string, company: string, fit: number, location: string, arrangement: string, salary: string | null, d: number, reasons: Reason[], summary: string) => ({
  id: `mt_${company.toLowerCase().replace(/\W+/g, "")}`,
  title, companyName: company, url: jobUrl(company, title.toLowerCase().replace(/\W+/g, "-")),
  location, arrangement, salary, postedAt: daysAgo(d, 3), fit, reasons, summary, status: "new" as "new" | "approved" | "skipped",
  foundAt: daysAgo(0, d + 1),
  ...(RESUME_PICK[company] ?? { resumeId: "res_01", resumeWhy: "Your default; it covers the product work this role asks for" }),
});
export const matches = [
  m("Product Designer", "Raycast", 94, "Remote (Europe)", "remote", "€95k – €120k", 0,
    [{ kind: "good", text: "Title matches “Product Designer”" }, { kind: "good", text: "Remote, within your time zones" }, { kind: "good", text: "Salary inside your range" }, { kind: "good", text: "Figma, prototyping and design systems are all on your resume" }],
    "Own end-to-end flows in a keyboard-first productivity app. Small team, ships weekly."),
  m("Product Designer, Payments", "Wise", 89, "London, UK", "hybrid", "£75k – £92k", 1,
    [{ kind: "good", text: "Fintech, like 3 of your last 4 roles" }, { kind: "good", text: "London is one of your locations" }, { kind: "good", text: "Offers visa sponsorship" }, { kind: "warn", text: "Hybrid, 2 days in office" }],
    "Design cross-border payment flows used by 16M customers. Sponsorship available."),
  m("Senior UX Designer", "Moniepoint", 86, "Lagos, Nigeria", "hybrid", null, 2,
    [{ kind: "good", text: "Senior level matches your 7 years" }, { kind: "good", text: "Lagos is one of your locations" }, { kind: "warn", text: "Salary isn't listed" }],
    "Lead research and UX for merchant banking tools across Africa."),
  m("Product Designer", "Mercury", 81, "Remote (US)", "remote", "$140k – $170k", 3,
    [{ kind: "good", text: "Salary at the top of your range" }, { kind: "good", text: "Remote" }, { kind: "warn", text: "US time zones only" }, { kind: "warn", text: "Asks for US work authorization" }],
    "Banking for startups. Work on onboarding and the treasury dashboard."),
  m("Brand & Product Designer", "Arc", 74, "New York, US", "in_office", "$150k – $190k", 4,
    [{ kind: "good", text: "Strong portfolio fit: visual and product work" }, { kind: "bad", text: "In office, New York only" }, { kind: "warn", text: "Half the role is brand work" }],
    "Shape the look and feel of a browser, from marketing pages to in-product UI."),
  m("UX Designer", "Andela", 71, "Remote (Africa)", "remote", "$60k – $75k", 5,
    [{ kind: "good", text: "Remote" }, { kind: "bad", text: "Pays less than your $90k minimum" }, { kind: "warn", text: "Mid level; you're senior" }],
    "Design talent-matching tools connecting engineers with global companies."),
  m("Lead Designer", "Chipper Cash", 68, "Remote", "remote", null, 6,
    [{ kind: "good", text: "Fintech" }, { kind: "warn", text: "Lead role; asks for people management" }, { kind: "warn", text: "Salary isn't listed" }],
    "Build and lead a team of four designers across product squads."),
];

export const answers = [
  { id: "an_01", category: "Work authorization", question: "Do you require visa sponsorship?", answer: "Yes for the UK and US. No for Nigeria.", source: "you", usedCount: 14, lastUsedAt: daysAgo(0, 2) },
  { id: "an_02", category: "Work authorization", question: "Are you legally authorized to work in the country of this job?", answer: "Only in Nigeria without sponsorship.", source: "profile", usedCount: 11, lastUsedAt: daysAgo(1) },
  { id: "an_03", category: "Compensation", question: "What are your salary expectations?", answer: "USD 110,000 – 130,000, open to discussing the full package.", source: "you", usedCount: 9, lastUsedAt: daysAgo(0, 4) },
  { id: "an_04", category: "Logistics", question: "What is your notice period?", answer: "30 days.", source: "profile", usedCount: 12, lastUsedAt: daysAgo(0, 4) },
  { id: "an_05", category: "Logistics", question: "Earliest start date", answer: "Four weeks from offer.", source: "you", usedCount: 3, lastUsedAt: daysAgo(1) },
  { id: "an_06", category: "Logistics", question: "Are you willing to relocate?", answer: "Yes, to London or Berlin.", source: "profile", usedCount: 6, lastUsedAt: daysAgo(3) },
  { id: "an_07", category: "Experience", question: "How many years of product design experience do you have?", answer: "7 years.", source: "iris", usedCount: 10, lastUsedAt: daysAgo(0, 4) },
  { id: "an_08", category: "Experience", question: "Describe a design system you have built or maintained.", answer: "At Kora I built the component library from scratch: 60 components, tokens synced from Figma, adopted by 4 product teams within a quarter.", source: "iris", usedCount: 4, lastUsedAt: daysAgo(2) },
  { id: "an_09", category: "Motivation", question: "Why do you want to work here?", answer: "Written fresh for each company from the job post and your resume.", source: "iris", usedCount: 13, lastUsedAt: daysAgo(0, 2), generated: true },
  { id: "an_10", category: "Links", question: "Portfolio password", answer: null, source: "iris", usedCount: 0, lastUsedAt: null, askedBy: "Canva" },
  { id: "an_11", category: "Experience", question: "Have you shipped work for a regulated financial product?", answer: null, source: "iris", usedCount: 0, lastUsedAt: null, askedBy: "Monzo" },
];

// ---------- Suggested build: inbox sync, interviews, plans and billing.
const at = (dDays: number, hour: number, min = 0) => { const d = new Date(now + dDays * 864e5); d.setHours(hour, min, 0, 0); return d.toISOString(); };
const job = (company: string) => jobApplications.find((j) => j.companyName === company)!;
const weekday = (dDays: number) => new Date(now + dDays * 864e5).toLocaleDateString("en-GB", { weekday: "long" });
const link = (company: string) => { const j = job(company); return { jobId: j.id, companyName: company, jobTitle: j.jobTitle, url: j.url }; };

export const inboxConnection = { provider: "gmail", email: "ada.okafor@gmail.com", connectedAt: daysAgo(30), lastSyncAt: daysAgo(0, 0.2), scanned: 1284, matched: 23 };

export const inboxMessages = [
  { id: "em_01", ...link("Stripe"), kind: "interview", from: { name: "Maya Chen", email: "maya@stripe.com" }, subject: "Next step: chat with our design manager",
    snippet: "Thanks for speaking with Jordan last week. We'd love to set up a 45 minute call with Maya, our design manager…", receivedAt: daysAgo(0, 2),
    body: "Hi Ada,\n\nThanks for speaking with Jordan last week. We'd love to set up a 45 minute call with Maya, our design manager, to go deeper on your payments work.\n\nYou're booked for tomorrow at 3:00pm on Google Meet. If that doesn't work, reply here with two other times.\n\nBest,\nMaya", effect: "Added the interview for tomorrow, 3:00pm", reviewed: false },
  { id: "em_02", ...link("GitHub"), kind: "reply", from: { name: "Tomi Bello", email: "tomi.bello@github.com" }, subject: "Quick question about your application",
    snippet: "Hi Ada, before we move forward, could you share whether you'd be open to a contract-to-hire arrangement for the first…", receivedAt: daysAgo(0, 5),
    body: "Hi Ada,\n\nBefore we move forward, could you share whether you'd be open to a contract-to-hire arrangement for the first six months?\n\nThanks,\nTomi", effect: "Needs a reply from you", reviewed: false, needsReply: true },
  { id: "em_03", ...link("Kuda"), kind: "interview", from: { name: "Kuda Talent", email: "talent@kuda.com" }, subject: "Portfolio review: Lead Product Designer",
    snippet: `Congratulations on moving to the next stage. Your portfolio review is confirmed for ${weekday(3)} at 11:00…`, receivedAt: daysAgo(1, 3),
    body: `Hi Ada,\n\nCongratulations on moving to the next stage. Your portfolio review is confirmed for ${weekday(3)} at 11:00 WAT on Zoom with Chidi and Funmi.\n\nPlease prepare two case studies, about 20 minutes each.\n\nKuda Talent Team`, effect: `Added the interview for ${weekday(3)}, 11:00am`, reviewed: true },
  { id: "em_04", ...link("Paystack"), kind: "offer", from: { name: "Paystack People", email: "people@paystack.com" }, subject: "Your offer from Paystack",
    snippet: "We're delighted to offer you the role of UX Designer. Your offer letter is attached, please review it by…", receivedAt: daysAgo(2, 1),
    body: "Hi Ada,\n\nWe're delighted to offer you the role of UX Designer. Your offer letter is attached; please review it by the end of next week.\n\nWarmly,\nPaystack People", effect: "Moved to Offer", reviewed: true },
  { id: "em_05", ...link("Flutterwave"), kind: "rejection", from: { name: "Flutterwave Careers", email: "careers@flutterwavego.com" }, subject: "Update on your application",
    snippet: "Thank you for your interest in Flutterwave. After careful consideration, we've decided to move forward with other…", receivedAt: daysAgo(4, 2),
    body: "Hi Ada,\n\nThank you for your interest in Flutterwave. After careful consideration, we've decided to move forward with other candidates for this role.\n\nWe'll keep your details on file.\n\nFlutterwave Careers", effect: "Moved to Rejected", reviewed: true },
  { id: "em_06", ...link("Figma"), kind: "received", from: { name: "Figma Recruiting", email: "no-reply@greenhouse.io" }, subject: "Thanks for applying to Figma",
    snippet: "We've received your application for Product Designer. Our team reviews every application and will be in touch…", receivedAt: daysAgo(3, 1),
    body: "Hi Ada,\n\nWe've received your application for Product Designer. Our team reviews every application and will be in touch if there's a fit.\n\nFigma Recruiting", effect: "Confirmed it was received", reviewed: true },
  { id: "em_07", ...link("GitHub"), kind: "assessment", from: { name: "GitHub Hiring", email: "hiring@github.com" }, subject: "Design exercise for Senior Designer, Platform",
    snippet: "As a next step, we'd like you to complete a short design exercise. You'll have 5 days from opening the link…", receivedAt: daysAgo(1, 8),
    body: "Hi Ada,\n\nAs a next step, we'd like you to complete a short design exercise. You'll have 5 days from opening the link.\n\nGitHub Hiring", effect: "Moved to Interviewing · exercise due in 5 days", reviewed: false },
];

const person = (name: string, title: string) => ({ name, title });
export const interviews = [
  { id: "iv_01", ...link("Stripe"), stage: "Hiring manager", startsAt: at(1, 15), durationMins: 45, format: "video", location: "meet.google.com/xvd-pqra-ktm", interviewers: [person("Maya Chen", "Design Manager")], source: "inbox", status: "scheduled", outcome: null, notes: "" },
  { id: "iv_02", ...link("Kuda"), stage: "Portfolio review", startsAt: at(3, 11), durationMins: 60, format: "video", location: "zoom.us/j/84213390021", interviewers: [person("Chidi Eze", "Head of Design"), person("Funmi Ade", "Senior Product Designer")], source: "inbox", status: "scheduled", outcome: null, notes: "Bring the payments dashboard and the onboarding case study." },
  { id: "iv_03", ...link("Stripe"), stage: "Recruiter screen", startsAt: at(-4, 10), durationMins: 30, format: "phone", location: "+44 20 3966 2110", interviewers: [person("Jordan Lee", "Recruiter")], source: "inbox", status: "done", outcome: "passed", notes: "Asked about visa timing. Salary band shared: £85–100k." },
  { id: "iv_04", ...link("Kuda"), stage: "Recruiter screen", startsAt: at(-6, 14), durationMins: 30, format: "video", location: "meet.google.com/kud-aaaa-bbb", interviewers: [person("Ife Okon", "Talent Partner")], source: "manual", status: "done", outcome: "passed", notes: "" },
  { id: "iv_05", ...link("Paystack"), stage: "Final panel", startsAt: at(-9, 13), durationMins: 90, format: "onsite", location: "3a Ladoke Akintola St, Ikeja, Lagos", interviewers: [person("Ezra Olubi", "CTO"), person("Bimpe Ade", "Design Lead")], source: "inbox", status: "done", outcome: "passed", notes: "Went well. They liked the research plan." },
  { id: "iv_06", ...link("Flutterwave"), stage: "Design exercise review", startsAt: at(-14, 16), durationMins: 60, format: "video", location: "meet.google.com/flw-ccc-ddd", interviewers: [person("Seyi Adams", "Product Design Manager")], source: "inbox", status: "done", outcome: "rejected", notes: "" },
  { id: "iv_07", ...link("Duolingo"), stage: "Final round", startsAt: at(-33, 17), durationMins: 120, format: "video", location: "meet.google.com/duo-eee-fff", interviewers: [person("Ana Ruiz", "Design Director")], source: "manual", status: "done", outcome: "passed", notes: "" },
];

export const prepFor = (company: string) => ({
  about: company === "Kuda" ? "Kuda is a digital bank for Africans at home and abroad. The Lead role owns savings and cards, and manages two designers."
    : "Stripe builds payments infrastructure for the internet. This team designs the Dashboard experience for businesses moving money.",
  claims: ["7 years of product design, 4 in fintech", "Led a payments dashboard redesign that cut support tickets 32%", "Built a 60-component design system adopted by 4 teams", "Needs visa sponsorship for the UK"],
  questions: ["Walk us through a project where research changed the direction.", "How do you work with engineers when scope has to shrink?", company === "Kuda" ? "How would you grow and support two designers?" : "How do you design for both new and expert users in one dashboard?", "What would you improve in our product today?"],
});

export const billing = {
  plan: "pro", interval: "month", status: "active", cancelAtPeriodEnd: false, renewsAt: at(12, 9),
  usage: { used: 212, limit: 300, periodStart: daysAgo(18), periodEnd: at(12, 9) },
  card: { brand: "Visa", last4: "4242", exp: "08/28" },
  invoices: [0, 1, 2, 3].map((i) => ({ id: `in_${2041 - i}`, date: daysAgo(18 + i * 30), amount: 19, currency: "USD", status: "paid", description: "Pro · monthly" })),
};
export const freeBilling = { plan: "free", interval: "month", status: "active", cancelAtPeriodEnd: false, renewsAt: null, usage: { used: 0, limit: 10, periodStart: daysAgo(0), periodEnd: at(30, 9) }, card: null, invoices: [] };
