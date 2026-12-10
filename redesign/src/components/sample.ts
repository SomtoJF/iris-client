import type { CoverLetter, DiscoveredJob, JobApplication } from "@/lib/api";

// Sample content for the landing page's product preview. Fictional companies, rendered by the real app components.
const ago = (d: number, h = 0) => new Date(Date.now() - d * 864e5 - h * 36e5).toISOString();

const base = { url: "#", hasApplicationData: true, appliedUsingExtension: false, createdAt: ago(1), updatedAt: ago(0) };
export const sampleApps: JobApplication[] = [
  { ...base, id: "s1", jobTitle: "Senior Product Designer", companyName: "Northwind", status: "processing", responseStatus: "none", createdAt: ago(0, 1) },
  { ...base, id: "s2", jobTitle: "Product Designer, Growth", companyName: "Halcyon", status: "applied", responseStatus: "interviewing", appliedAt: ago(2) },
  { ...base, id: "s3", jobTitle: "Design Engineer", companyName: "Lumen Labs", status: "blocked", responseStatus: "none", createdAt: ago(0, 5) },
  { ...base, id: "s4", jobTitle: "UX Designer", companyName: "Kestrel", status: "applied", responseStatus: "offer", appliedAt: ago(9) },
  { ...base, id: "s5", jobTitle: "Product Designer II", companyName: "Fieldnote", status: "applied", responseStatus: "none", appliedAt: ago(4) },
  { ...base, id: "s6", jobTitle: "Interaction Designer", companyName: "Arbor Health", status: "queued", responseStatus: "none", createdAt: ago(0, 0) },
];

export const sampleJobs: DiscoveredJob[] = [
  { title: "Senior Product Designer", companyName: "Northwind", url: "#", datePosted: ago(1), applied: true },
  { title: "Product Designer, Payments", companyName: "Tessera", url: "#", datePosted: ago(1), applied: false },
  { title: "Design Engineer", companyName: "Lumen Labs", url: "#", datePosted: ago(2), applied: false },
  { title: "Brand & Product Designer", companyName: "Oriel", url: "#", datePosted: ago(3), applied: false },
  { title: "Product Designer", companyName: "Quarry", url: "#", datePosted: ago(5), applied: false },
];

export const sampleLetter: CoverLetter = {
  id: "l1", companyName: "Halcyon", jobTitle: "Product Designer, Growth", jobDescription: "", coverLetterPreview: "", url: "#", resumeId: "r1", status: "ready", createdAt: ago(2),
  coverLetter: "Dear Halcyon team,\n\nI'm applying for the Product Designer, Growth role. For the past five years I've designed onboarding and checkout flows for consumer apps, most recently cutting first-week drop-off by a fifth with a simpler sign-up.\n\nYour focus on small, measured experiments is how I like to work: ship the smallest change, watch what people do, and keep what helps.\n\nI'd love to talk.\n\nAda",
};

import type { MailMessage, Match } from "@/lib/api";

export const sampleMatches: Match[] = ([
  ["Product Designer", "Tessera", 94, "Remote (Europe)", "€95k – €120k", "Remote, within your time zones"],
  ["Senior Product Designer", "Northwind", 89, "London, UK", "£80k – £95k", "Offers visa sponsorship"],
  ["UX Designer, Payments", "Quarry", 83, "Remote", null, "Salary isn't listed"],
  ["Design Engineer", "Lumen Labs", 76, "Berlin, DE", "€85k – €100k", "Asks for 2 days in office"],
] as const).map(([title, companyName, fit, location, salary, why], i) => ({
  id: `sm${i}`, title, companyName, url: "#", location, arrangement: "remote", salary, postedAt: ago(i), foundAt: ago(0, i), fit, summary: "",
  reasons: [{ kind: i < 2 ? "good" : "warn", text: why }], status: "new",
}));

export const sampleMail: MailMessage[] = ([
  ["Halcyon", "interview", "Next step: chat with our design lead", "Added the interview for Thursday, 3:00pm", 2],
  ["Kestrel", "offer", "Your offer from Kestrel", "Moved to Offer", 20],
  ["Fieldnote", "reply", "Quick question about your application", "Needs a reply from you", 26],
  ["Oriel", "rejection", "Update on your application", "Moved to Rejected", 50],
] as const).map(([companyName, kind, subject, effect, h], i) => ({
  id: `sm${i}`, companyName, kind, subject, effect, url: "#", from: { name: `${companyName} Talent`, email: "" }, snippet: "", body: "", receivedAt: ago(0, h), reviewed: i > 0,
}));
