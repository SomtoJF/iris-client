// Real app screens on the landing page. Each shot mounts the app's own page components (Matches, Inbox,
// Schedule, Answer bank) and the real sidebar, fed the same sample data as the demo account (real companies,
// real logos), then scales the 1440px-wide app down like a screenshot. Nothing is fetched: every query is
// seeded and queries are off by default. The screen is inert, so visitors can't click into it; landing
// scripts "use" it by changing the seeded data and moving a cursor over it.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { MailMessage } from "@/lib/api";
import { cn } from "./ui";
import { Sidebar } from "./Shell";

const now = Date.now();
const ago = (d: number, h = 0) => new Date(now - d * 864e5 - h * 36e5).toISOString();
const at = (d: number, hour: number, min = 0) => { const x = new Date(now + d * 864e5); x.setHours(hour, min, 0, 0); return x.toISOString(); };
const SITES: Record<string, string> = {
  Raycast: "https://www.raycast.com/careers", Wise: "https://wise.jobs/job", Moniepoint: "https://moniepoint.com/careers", Mercury: "https://mercury.com/jobs",
  Arc: "https://jobs.ashbyhq.com/arc", Andela: "https://andela.com/careers", "Chipper Cash": "https://jobs.lever.co/chippercash", Stripe: "https://stripe.com/jobs/listing",
  GitHub: "https://boards.greenhouse.io/github/jobs", Kuda: "https://jobs.lever.co/kuda", Paystack: "https://paystack.com/careers", Flutterwave: "https://flutterwave.com/careers",
  Figma: "https://www.figma.com/careers", Linear: "https://linear.app/careers", Monzo: "https://monzo.com/careers", Revolut: "https://www.revolut.com/careers/position",
};
const url = (c: string, slug = "role") => `${SITES[c] ?? "https://jobs.example.com"}/${slug}`;

// ---------- The demo account's data (lab/fixtures.ts), trimmed to what these screens read

type R = { kind: "good" | "warn" | "bad"; text: string };
const match = (title: string, company: string, fit: number, location: string, arrangement: string, salary: string | null, d: number, reasons: R[], summary: string) => ({
  id: `mt_${company.toLowerCase().replace(/\W+/g, "")}`, title, companyName: company, url: url(company, title.toLowerCase().replace(/\W+/g, "-")),
  location, arrangement, salary, postedAt: ago(d, 3), fit, reasons, summary, status: "new" as "new" | "approved" | "skipped", foundAt: ago(0, d + 1),
});
export const MATCHES = () => [
  match("Product Designer", "Raycast", 94, "Remote (Europe)", "remote", "€95k – €120k", 0, [{ kind: "good", text: "Title matches “Product Designer”" }, { kind: "good", text: "Remote, within your time zones" }], "Own end-to-end flows in a keyboard-first productivity app."),
  match("Product Designer, Payments", "Wise", 89, "London, UK", "hybrid", "£75k – £92k", 1, [{ kind: "good", text: "Fintech, like 3 of your last 4 roles" }, { kind: "warn", text: "Hybrid, 2 days in office" }], "Design cross-border payment flows."),
  match("Senior UX Designer", "Moniepoint", 86, "Lagos, Nigeria", "hybrid", null, 2, [{ kind: "good", text: "Senior level matches your 7 years" }, { kind: "warn", text: "Salary isn't listed" }], "Lead research and UX for merchant banking tools."),
  match("Product Designer", "Mercury", 81, "Remote (US)", "remote", "$140k – $170k", 3, [{ kind: "good", text: "Salary at the top of your range" }, { kind: "warn", text: "US time zones only" }], "Banking for startups."),
  match("Brand & Product Designer", "Arc", 74, "New York, US", "in_office", "$150k – $190k", 4, [{ kind: "bad", text: "In office, New York only" }], "Shape the look and feel of a browser."),
  match("UX Designer", "Andela", 71, "Remote (Africa)", "remote", "$60k – $75k", 5, [{ kind: "bad", text: "Pays less than your $90k minimum" }], "Design talent-matching tools."),
  match("Lead Designer", "Chipper Cash", 68, "Remote", "remote", null, 6, [{ kind: "warn", text: "Lead role; asks for people management" }], "Build and lead a team of four designers."),
];

const AUTOPILOT = {
  enabled: true, mode: "review", autoThreshold: 85, dailyLimit: 15, todayCount: 6, nextRunAt: new Date(now + 2 * 36e5).toISOString(), lastRunAt: ago(0, 2), resumeId: "res_01",
  targets: { titles: ["Product Designer", "Senior Product Designer", "UX Designer"], locations: ["Remote", "London, UK", "Lagos, Nigeria"], arrangements: ["remote", "hybrid"], seniority: ["mid", "senior"], salaryFloor: 90000, salaryMax: 160000, currency: "USD", postedWithinDays: 14, needsSponsorship: true, excludeCompanies: [], excludeKeywords: [] },
};

const link = (company: string, jobTitle: string) => ({ jobId: `job_${company.toLowerCase()}`, companyName: company, jobTitle, url: url(company) });
const mail = (id: string, company: string, job: string, kind: string, name: string, email: string, subject: string, snippet: string, hoursAgo: number, reviewed: boolean, extra: object = {}) =>
  ({ id, ...link(company, job), kind, from: { name, email }, subject, snippet, body: snippet, receivedAt: ago(0, hoursAgo), effect: "", reviewed, ...extra });
export const MAILS = (): MailMessage[] => [
  mail("em_01", "Stripe", "Senior Product Designer", "interview", "Maya Chen", "maya@stripe.com", "Next step: chat with our design manager", "Thanks for speaking with Jordan last week. We'd love to set up a 45 minute call with Maya, our design manager…", 2, false),
  mail("em_02", "GitHub", "Senior Designer, Platform", "reply", "Tomi Bello", "tomi.bello@github.com", "Quick question about your application", "Hi Ada, before we move forward, could you share whether you'd be open to a contract-to-hire arrangement for the first…", 5, false, { needsReply: true }),
  mail("em_07", "GitHub", "Senior Designer, Platform", "assessment", "GitHub Hiring", "hiring@github.com", "Design exercise for Senior Designer, Platform", "As a next step, we'd like you to complete a short design exercise. You'll have 5 days from opening the link…", 32, false),
  mail("em_03", "Kuda", "Lead Product Designer", "interview", "Kuda Talent", "talent@kuda.com", "Portfolio review: Lead Product Designer", "Congratulations on moving to the next stage. Your portfolio review is confirmed for Thursday at 11:00…", 27, true),
  mail("em_04", "Paystack", "UX Designer", "offer", "Paystack People", "people@paystack.com", "Your offer from Paystack", "We're delighted to offer you the role of UX Designer. Your offer letter is attached, please review it by…", 49, true),
  mail("em_06", "Figma", "Product Designer", "received", "Figma Recruiting", "no-reply@greenhouse.io", "Thanks for applying to Figma", "We've received your application for Product Designer. Our team reviews every application and will be in touch…", 73, true),
  mail("em_05", "Flutterwave", "Product Designer II", "rejection", "Flutterwave Careers", "careers@flutterwavego.com", "Update on your application", "Thank you for your interest in Flutterwave. After careful consideration, we've decided to move forward with other…", 98, true),
] as MailMessage[];
/** Replies that land while the Inbox demo plays, newest first. */
export const INCOMING: MailMessage[] = [
  mail("em_in1", "Wise", "Product Designer, Payments", "interview", "Wise Talent", "talent@wise.com", "Interview: Product Designer, Payments", "Hi Ada, we loved your application and would like to invite you to a 30 minute call with our design lead…", 0, false),
  mail("em_in2", "Raycast", "Product Designer", "received", "Raycast", "jobs@raycast.com", "Thanks for applying to Raycast", "We've got your application for Product Designer and we'll get back to you within two weeks…", 0, false),
  mail("em_in3", "Mercury", "Product Designer", "reply", "Sam Ortiz", "sam@mercury.com", "Can you share your US work authorization?", "Hi Ada, thanks for applying. Before we schedule a call, could you confirm whether you'd need…", 0, false, { needsReply: true }),
] as MailMessage[];

const person = (name: string, title: string) => ({ name, title });
export const INTERVIEWS = () => [
  { id: "iv_01", ...link("Stripe", "Senior Product Designer"), stage: "Hiring manager", startsAt: at(1, 15), durationMins: 45, format: "video", location: "meet.google.com/xvd-pqra-ktm", interviewers: [person("Maya Chen", "Design Manager")], source: "inbox", status: "scheduled", outcome: null, notes: "" },
  { id: "iv_02", ...link("Kuda", "Lead Product Designer"), stage: "Portfolio review", startsAt: at(3, 11), durationMins: 60, format: "video", location: "zoom.us/j/84213390021", interviewers: [person("Chidi Eze", "Head of Design")], source: "inbox", status: "scheduled", outcome: null, notes: "" },
  { id: "iv_03", ...link("Stripe", "Senior Product Designer"), stage: "Recruiter screen", startsAt: at(-4, 10), durationMins: 30, format: "phone", location: "+44 20 3966 2110", interviewers: [person("Jordan Lee", "Recruiter")], source: "inbox", status: "done", outcome: "passed", notes: "" },
  { id: "iv_04", ...link("Kuda", "Lead Product Designer"), stage: "Recruiter screen", startsAt: at(-6, 14), durationMins: 30, format: "video", location: "meet.google.com/kud-aaaa-bbb", interviewers: [person("Ife Okon", "Talent Partner")], source: "manual", status: "done", outcome: "passed", notes: "" },
  { id: "iv_05", ...link("Paystack", "UX Designer"), stage: "Final panel", startsAt: at(-9, 13), durationMins: 90, format: "onsite", location: "3a Ladoke Akintola St, Ikeja, Lagos", interviewers: [person("Bimpe Ade", "Design Lead")], source: "inbox", status: "done", outcome: "passed", notes: "" },
];
/** The interview the Schedule demo adds (it came from the Wise email). */
export const NEW_INTERVIEW = { id: "iv_new", ...link("Wise", "Product Designer, Payments"), stage: "Design lead call", startsAt: at(2, 14), durationMins: 30, format: "video", location: "meet.google.com/wse-desi-gnl", interviewers: [person("Priya Shah", "Design Lead")], source: "inbox", status: "scheduled", outcome: null, notes: "" };

export const ANSWERS = () => [
  { id: "an_01", category: "Work authorization", question: "Do you require visa sponsorship?", answer: "Yes for the UK and US. No for Nigeria.", source: "you", usedCount: 14, lastUsedAt: ago(0, 2) },
  { id: "an_03", category: "Compensation", question: "What are your salary expectations?", answer: "USD 110,000 – 130,000, open to discussing the full package.", source: "you", usedCount: 9, lastUsedAt: ago(0, 4) },
  { id: "an_04", category: "Logistics", question: "What is your notice period?", answer: "30 days.", source: "profile", usedCount: 12, lastUsedAt: ago(0, 4) },
  { id: "an_06", category: "Logistics", question: "Are you willing to relocate?", answer: "Yes, to London or Berlin.", source: "profile", usedCount: 6, lastUsedAt: ago(3) },
  { id: "an_07", category: "Experience", question: "How many years of product design experience do you have?", answer: "7 years.", source: "iris", usedCount: 10, lastUsedAt: ago(0, 4) },
  { id: "an_09", category: "Motivation", question: "Why do you want to work here?", answer: "Written fresh for each company from the job post and your resume.", source: "iris", usedCount: 13, lastUsedAt: ago(0, 2), generated: true },
  { id: "an_11", category: "Experience", question: "Have you shipped work for a regulated financial product?", answer: null, source: "iris", usedCount: 0, lastUsedAt: null, askedBy: "Monzo" },
];

const ME = { id: "u_ada", isAdmin: false, firstName: "Ada", lastName: "Okafor", email: "ada.okafor@gmail.com", isOnboardingComplete: true, isResumeOnboardingComplete: true, createdAt: ago(60) };
const BILLING = { plan: "pro", interval: "month", status: "active", cancelAtPeriodEnd: false, renewsAt: at(12, 9), usage: { used: 212, limit: 300, periodStart: ago(18), periodEnd: at(12, 9) }, card: null, invoices: [] };

/** A query client holding the demo account. Queries never run on their own; scripts change the data. */
export function demoClient() {
  const qc = new QueryClient({ defaultOptions: { queries: { enabled: false, staleTime: Infinity, gcTime: Infinity, retry: false, refetchOnWindowFocus: false, refetchOnMount: false } } });
  qc.setQueryData(["me"], ME);
  qc.setQueryData(["billing"], BILLING);
  qc.setQueryData(["autopilot"], AUTOPILOT);
  qc.setQueryData(["matches"], MATCHES());
  qc.setQueryData(["inbox"], { connection: { provider: "gmail", email: "ada.okafor@gmail.com", connectedAt: ago(30), lastSyncAt: ago(0, 0.2), scanned: 1284, matched: 23 }, messages: MAILS() });
  qc.setQueryData(["interviews"], INTERVIEWS());
  qc.setQueryData(["answers"], ANSWERS());
  return qc;
}

// ---------- The screen: the app at 1440 × 900 (or `size`), scaled to fit its box

type Crop = { x: number; y: number; w: number; h: number };

/**
 * `page` renders inside the app frame: the real sidebar pinned to `at` (when `sidebar`), then the page.
 * `crop` shows only part of the 1440 × 900 canvas, scaled so its width fills the box.
 */
export function Screen({ client, at, page, sidebar = true, size = { w: 1440, h: 900 }, crop, className, overlay }:
  { client: QueryClient; at: string; page: ReactNode; sidebar?: boolean; size?: { w: number; h: number }; crop?: Crop; className?: string; overlay?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const c = crop ?? { x: 0, y: 0, ...size };
  const k = w / c.w;
  return (
    <div ref={box} className={cn("relative overflow-hidden", className)} style={{ height: c.h * k || undefined, aspectRatio: w ? undefined : `${c.w} / ${c.h}` }}>
      {w > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} inert aria-hidden
          className="v2 absolute left-0 top-0 flex origin-top-left bg-white text-left" style={{ width: size.w, height: size.h, transform: `scale(${k}) translate(${-c.x}px, ${-c.y}px)` }}>
          <QueryClientProvider client={client}>
            {sidebar && <aside className="w-[260px] shrink-0 border-r border-grey-100 bg-grey-25"><Sidebar at={at} onCollapse={() => {}} /></aside>}
            <main className="relative min-w-0 flex-1 overflow-hidden">{page}</main>
          </QueryClientProvider>
        </motion.div>
      )}
      {overlay}
    </div>
  );
}

/** Where `el` sits inside `frame`, in the frame's own pixels (works through the screen's scale). */
export function spot(frame: HTMLElement | null, el: Element | null | undefined, dx = 0.5, dy = 0.5) {
  const f = frame?.getBoundingClientRect(), r = el?.getBoundingClientRect();
  return f && r ? { x: r.left - f.left + r.width * dx, y: r.top - f.top + r.height * dy } : null;
}
