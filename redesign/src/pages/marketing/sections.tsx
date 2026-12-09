import { BookOpen, BriefcaseBusiness, CalendarDays, Check, Eye, FileText, Link2, Lock, Mail, Receipt, Rocket, Search, Shield, Inbox as InboxIcon } from "@/ui/icons";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { PlanCard, PLANS, type Interval } from "@/components/billing";
import { buttonClass, cn, Rise, Segmented } from "@/ui";

// ---------- Primary build: the original landing's pain and feature sections, redesigned.
const pains = [
  ["You're stuck in repetitive forms", "The same name, CV and work history typed into a slightly different form, dozens of times a week."],
  ["Your tracking lives in a spreadsheet", "Statuses go stale the moment you update them, and follow-ups slip through the cracks."],
  ["Every role wants a fresh cover letter", "You're rewriting the same three paragraphs and renaming the file, for every single application."],
];
export function PainSection() {
  return (
    <section className="mx-auto max-w-[1040px] px-5 pt-40 sm:px-8">
      <Rise className="mb-12 text-center">
        <h2 className="t-h2 mx-auto max-w-[620px]">Applying shouldn&apos;t be a second job</h2>
        <p className="mx-auto mt-3 max-w-[520px] text-[16px] text-ink/55">Boards, spreadsheets, documents, reminders. Your search is scattered across tools that don&apos;t talk to each other.</p>
      </Rise>
      <div className="grid gap-3 md:grid-cols-3">
        {pains.map(([t, b], i) => (
          <Rise key={t} delay={i * 0.05} className="rounded-2xl border border-line bg-card p-6">
            <span className="text-[12px] font-medium tabular-nums text-ink/35">0{i + 1}</span>
            <h3 className="mt-3 text-[16px] font-medium tracking-[-0.01em]">{t}</h3>
            <p className="mt-2 text-[14px] leading-[1.55] text-ink/55">{b}</p>
          </Rise>
        ))}
      </div>
    </section>
  );
}

const features: [ReactNode, string, string, string][] = [
  [<Search />, "Search", "Job search, built in", "Integrated job discovery. Find open roles without ever leaving the app."],
  [<BriefcaseBusiness />, "Track", "Application tracker", "Real-time status across every application, all in one place."],
  [<Link2 />, "Apply", "Any job, any site", "Found a role online? Paste the link and Iris applies on your behalf."],
  [<FileText />, "Letters", "Cover letters, handled", "Personalised letters based on your CV and company research."],
  [<BookOpen />, "Profile", "Your profile, once", "Fill in your details once. Iris pulls from them for every application."],
];
export function FeatureGrid() {
  return (
    <section className="mx-auto max-w-[1040px] px-5 pt-40 sm:px-8">
      <Rise className="mb-12 text-center">
        <h2 className="t-h2">Your complete job-search stack</h2>
        <p className="mx-auto mt-3 max-w-[480px] text-[16px] text-ink/55">Search, apply, write and track in one place. Fill your profile once. Iris handles everything downstream.</p>
      </Rise>
      <div className="grid gap-3 md:grid-cols-6">
        {features.map(([icon, label, t, b], i) => (
          <Rise key={t} delay={i * 0.04} className={cn("rounded-2xl border border-line bg-card p-6", i < 2 ? "md:col-span-3" : "md:col-span-2")}>
            <div className="flex items-center gap-2 text-[12.5px] font-medium text-ink/45 [&_svg]:size-4">{icon}{label}</div>
            <h3 className="mt-6 text-[16px] font-medium tracking-[-0.01em]">{t}</h3>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-ink/55">{b}</p>
          </Rise>
        ))}
      </div>
    </section>
  );
}

// ---------- Suggested build: Autopilot, trust, pricing.
const loop: [ReactNode, string, string][] = [
  [<Rocket />, "Set your search once", "Titles, places, salary floor, companies to avoid. Iris searches every day against those rules."],
  [<InboxIcon />, "Approve what fits", "Each match shows a fit score and why. Approve in one tap, or let Iris send strong matches on its own."],
  [<BriefcaseBusiness />, "Iris applies", "Forms, screening questions and a cover letter for that role, from your profile and answer bank."],
  [<Mail />, "Replies sort themselves", "Connect your email and Iris reads invites, rejections and offers, then updates your tracker."],
  [<CalendarDays />, "Walk in prepared", "Interviews land on one page with what you sent them and the questions to expect."],
];
export function AutopilotLoop() {
  return (
    <section id="how" className="mx-auto max-w-[1040px] scroll-mt-24 px-5 pt-40 sm:px-8">
      <Rise className="mb-12 text-center">
        <h2 className="t-h2">Set it up once. Check in when it matters.</h2>
        <p className="mx-auto mt-3 max-w-[520px] text-[16px] text-ink/55">Iris runs your search every day. You spend your time on the replies, not the forms.</p>
      </Rise>
      <ol className="grid gap-3 md:grid-cols-5">
        {loop.map(([icon, t, b], i) => (
          <Rise key={t} delay={i * 0.05} className="rounded-2xl border border-line bg-card p-5">
            <div className="flex items-center justify-between">
              <span className="grid size-8 place-items-center rounded-[10px] bg-iris-soft text-iris-ink [&_svg]:size-4">{icon}</span>
              <span className="text-[12px] tabular-nums text-ink/30">0{i + 1}</span>
            </div>
            <h3 className="mt-5 text-[15px] font-medium tracking-[-0.01em]">{t}</h3>
            <p className="mt-1.5 text-[13.5px] leading-[1.55] text-ink/55">{b}</p>
          </Rise>
        ))}
      </ol>
    </section>
  );
}

const trust: [ReactNode, string, string][] = [
  [<Eye />, "Nothing goes out unseen", "Start with every application waiting for your OK. Hand over more only when you trust it."],
  [<Receipt />, "A receipt for every application", "The resume version, every answer and the cover letter, exactly as sent."],
  [<BookOpen />, "Asks once, never guesses", "Unsure about salary or visa questions? Iris asks you, saves the answer and reuses it."],
  [<Shield />, "Volume with limits", "A daily cap, never the same role twice, and no more than two applications per company a month."],
  [<Lock />, "Read-only email", "Iris can't send, delete or move mail, and only keeps messages from companies you applied to."],
  [<Check />, "Your data, your call", "Disconnect or delete your account and everything Iris holds goes with it."],
];
export function TrustSection() {
  return (
    <section className="mx-auto max-w-[1040px] px-5 pt-40 sm:px-8">
      <Rise className="mb-12 text-center">
        <h2 className="t-h2">Built to apply a lot without embarrassing you</h2>
        <p className="mx-auto mt-3 max-w-[520px] text-[16px] text-ink/55">Mass applying only works if every application is one you&apos;d have sent yourself.</p>
      </Rise>
      <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {trust.map(([icon, t, b], i) => (
          <Rise key={t} delay={i * 0.03} className="bg-card p-6">
            <span className="text-ink/55 [&_svg]:size-5">{icon}</span>
            <h3 className="mt-4 text-[15px] font-medium tracking-[-0.01em]">{t}</h3>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-ink/55">{b}</p>
          </Rise>
        ))}
      </div>
    </section>
  );
}

export function PricingGrid({ id }: { id?: string }) {
  const [interval, setIv] = useState<Interval>("month");
  return (
    <section id={id} className="mx-auto max-w-[1040px] scroll-mt-24 px-5 pt-40 sm:px-8">
      <Rise className="mb-8 text-center">
        <h2 className="t-h2">Pricing</h2>
        <p className="mx-auto mt-3 max-w-[460px] text-[16px] text-ink/55">Start free. Upgrade when you want Iris searching and tracking for you. Cancel any time.</p>
        <Segmented className="mt-6" value={interval} onChange={setIv} options={[{ value: "month", label: "Monthly" }, { value: "year", label: "Yearly · 2 months free" }]} />
      </Rise>
      <Rise className="grid gap-3 md:grid-cols-3">
        {PLANS.map((p) => (
          <PlanCard key={p.id} plan={p} interval={interval} highlight={p.id === "pro"}
            cta={<Link to="/signup" className={buttonClass(p.id === "pro" ? "solid" : "outline", "md", "w-full")}>{p.id === "free" ? "Start free" : `Start with ${p.name}`}</Link>} />
        ))}
      </Rise>
      <p className="mt-4 text-center text-[13px] text-ink/45">Only applications that actually get submitted count toward your limit.</p>
    </section>
  );
}

/** Floating switch on public pages so reviewers can flip builds without signing in. */
export function BuildPill() {
  return null; // only one build ships here, so there is nothing to switch
}
