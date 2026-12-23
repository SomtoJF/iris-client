// The links between things. An application, the emails about it and the interview they booked all share a
// jobId, so each side panel lists the others ("Related"), and a company name anywhere opens a small card with
// your history there after a short hover (like a Wikipedia link preview). Pages stop being islands joined
// only by the sidebar.
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { api, type Interview, type JobApplication, type MailMessage } from "@/lib/api";
import { useInbox } from "@/pages/app/Inbox";
import { useInterviews } from "@/pages/app/Interviews";
import { ago, cn, Logo, MAIL, StatusPill } from "./ui";
import * as I from "./icons";

const useJobs = () => useQuery({ queryKey: ["jobs", "all"], queryFn: () => api.jobs({ page: 1, limit: 500 }), staleTime: 30_000 });
const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
const soon = (iso: string) => new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const ahead = (iv: Interview) => +new Date(iv.startsAt) > Date.now() && iv.status !== "cancelled";

/** Everything tied to one application, or to one company when `company` is given instead. */
export function useRelated({ jobId, company }: { jobId?: string; company?: string }) {
  const jobs = useJobs();
  const inbox = useInbox();
  const ivs = useInterviews();
  const hit = (x: { jobId?: string; companyName: string }) => (jobId ? x.jobId === jobId : same(x.companyName, company));
  const apps: JobApplication[] = (jobs.data?.data ?? []).filter((a) => (jobId ? a.id === jobId : same(a.companyName, company)));
  const mails: MailMessage[] = (inbox.data?.messages ?? []).filter(hit).sort((a, b) => +new Date(b.receivedAt) - +new Date(a.receivedAt));
  const interviews: Interview[] = (ivs.data ?? []).filter(hit).sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
  return { apps, mails, interviews, loading: jobs.isPending || inbox.isPending || ivs.isPending };
}

function Row({ to, icon, title, meta, right }: { to: string; icon: ReactNode; title: ReactNode; meta?: ReactNode; right?: ReactNode }) {
  return (
    <Link to={to} onClick={(e) => e.stopPropagation()}
      className="group/rel flex min-w-0 items-center gap-2.5 rounded-[10px] px-2 py-1.5 transition-colors hover:bg-grey-25">
      <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-grey-25 text-grey-500 group-hover/rel:bg-white [&_svg]:size-4">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="ts-sm block truncate text-grey-900">{title}</span>
        {meta && <span className="ts-xs block truncate text-grey-400">{meta}</span>}
      </span>
      {right}
      <I.Right className="size-4 shrink-0 text-grey-300 transition-transform group-hover/rel:translate-x-0.5" />
    </Link>
  );
}

const appRow = (a: JobApplication) => <Row key={a.id} to={`/applications?id=${a.id}`} icon={<I.SendIcon />} title={a.jobTitle} meta={a.appliedAt ? `Applied ${ago(a.appliedAt)}` : `Added ${ago(a.createdAt)}`} right={<StatusPill status={a.status} />} />;
const mailRow = (m: MailMessage) => <Row key={m.id} to={`/inbox?id=${m.id}`} icon={MAIL[m.kind].icon} title={m.subject} meta={`${m.from.name} · ${ago(m.receivedAt)}`} />;
const ivRow = (iv: Interview) => <Row key={iv.id} to={`/schedule?id=${iv.id}`} icon={<I.CalendarMonth />} title={iv.stage} meta={`${soon(iv.startsAt)} · ${iv.durationMins} min`} />;

/**
 * The "Related" section at the bottom of a side panel. `from` leaves out the kind of thing the panel already
 * shows. Renders nothing when there's nothing to link to.
 */
export function Related({ jobId, from, exclude = [] }: { jobId?: string; from: "application" | "mail" | "interview"; exclude?: string[] }) {
  const { apps, mails, interviews } = useRelated({ jobId });
  if (!jobId) return null;
  const rows = [
    ...(from !== "application" ? apps.map(appRow) : []),
    ...interviews.filter((x) => !exclude.includes(x.id)).map(ivRow),
    ...mails.filter((x) => !exclude.includes(x.id)).slice(0, 4).map(mailRow),
  ];
  if (!rows.length) return null;
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="ts-sm-bold text-grey-900">Related</h3>
      <div className="-mx-2 grid gap-0.5">{rows}</div>
    </section>
  );
}

/** A company name that previews your history there after a short hover. Mouse only: a tap just does what the row does. */
export function CompanyName({ name, url, children }: { name: string; url?: string; children?: ReactNode }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<{ x: number; y: number; up: boolean } | null>(null);
  const show = useRef(0);
  const hide = useRef(0);
  const enter = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(hide.current);
    if (at) return;
    show.current = window.setTimeout(() => {
      const r = anchor.current?.getBoundingClientRect(); if (!r) return;
      const up = r.bottom + 260 > window.innerHeight;
      setAt({ x: Math.min(r.left, window.innerWidth - 316), y: up ? r.top - 6 : r.bottom + 6, up });
    }, 450);
  };
  const leave = () => { window.clearTimeout(show.current); hide.current = window.setTimeout(() => setAt(null), 160); };
  useEffect(() => () => { window.clearTimeout(show.current); window.clearTimeout(hide.current); }, []);
  useEffect(() => {
    if (!at) return;
    const off = () => setAt(null);
    window.addEventListener("scroll", off, true);
    return () => window.removeEventListener("scroll", off, true);
  }, [at]);

  return (
    <>
      <span ref={anchor} onPointerEnter={enter} onPointerLeave={leave}
        className={cn("cursor-default decoration-grey-300 decoration-dotted underline-offset-[3px]", at && "underline")}>{children ?? name}</span>
      {createPortal(
        <AnimatePresence>
          {at && (
            <motion.div onPointerEnter={() => window.clearTimeout(hide.current)} onPointerLeave={leave} onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }}
              transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
              style={{ left: at.x, top: at.y, translateY: at.up ? "-100%" : 0, transformOrigin: at.up ? "bottom left" : "top left" }}
              className="v2-layer fixed z-[90] w-[300px] rounded-[14px] border border-grey-100 bg-white p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-8px_rgba(0,0,0,0.16)]">
              <CompanyCard name={name} url={url} />
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

function CompanyCard({ name, url }: { name: string; url?: string }) {
  const { apps, mails, interviews, loading } = useRelated({ company: name });
  const next = interviews.find(ahead);
  const latest = mails[0];
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2.5 px-2 pb-1 pt-1.5">
        <Logo name={name} url={url} size={24} />
        <div className="min-w-0 flex-1">
          <div className="ts-sm-bold truncate text-grey-900">{name}</div>
          <div className="ts-xs text-grey-400">
            {loading ? " " : apps.length ? `${apps.length} application${apps.length === 1 ? "" : "s"}${mails.length ? ` · ${mails.length} email${mails.length === 1 ? "" : "s"}` : ""}` : "You haven't applied here yet"}
          </div>
        </div>
      </div>
      {(apps.length > 0 || next || latest) && <div className="mx-1 h-px bg-grey-50" />}
      <div className="grid gap-0.5">
        {apps.slice(0, 3).map(appRow)}
        {next && ivRow(next)}
        {latest && mailRow(latest)}
      </div>
    </div>
  );
}
