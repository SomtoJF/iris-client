// Figma: Frame 2147226743 (Matches) + "Matches sidebar".
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { api, type Match, type Resume } from "@/lib/api";
import { useResumes } from "@/components/resumes";
import { useMatchDecision } from "@/pages/app/Matches";
import { ApplyButton } from "./Shell";
import {
  ago, AutopilotStrip, Btn, category, Check, Chip, cn, Detail, EmptyState, Footer, IconBtn, JobTitle, Logo, Page, PanelHead,
  PanelSection, Rule, Shimmer, SidePanel, Square, Tabs, TableHead, ToolButton, LinkPill, 
} from "./ui";
import * as I from "./icons";
import { PlaceIcon } from "./places";

type View = "new" | "approved" | "skipped";
type Sort = "fit" | "salary" | "newest";
const ARR = { remote: "Remote", hybrid: "Hybrid", in_office: "In office" } as const;
const COLS = "grid grid-cols-[38px_minmax(220px,1.7fr)_34px_minmax(140px,1fr)_minmax(150px,1fr)_minmax(130px,1fr)_minmax(150px,1fr)_132px] items-center";
const rname = (r?: Resume) => r ? r.displayName || r.fileName : "Default resume";

/** Not in the Figma: which resume goes with a match. With "pick the best" off, it's always the default. */
function useMatchResume() {
  const { data: resumes } = useResumes();
  const auto = useQuery({ queryKey: ["autopilot"], queryFn: api.autopilot });
  const best = auto.data?.pickBestResume ?? true;
  const guard = auto.data?.skipOnResumeGap ?? false;
  const active = resumes?.find((r) => r.isActive) ?? resumes?.[0];
  return {
    resumes, best, guard,
    of: (m: Match) => (best && resumes?.find((r) => r.id === m.resumeId)) || active,
    /** Held back: the role asks for something no resume shows, and the user asked Iris not to apply then. */
    held: (m: Match) => guard && !!m.resumeGap,
  };
}

/** Bar + number. ≥85 green (Property 1=high), 70–84 grey (optimal), below 70 yellow (low). */
export function Confidence({ fit, size = "sm" }: { fit: number; size?: "sm" | "md" }) {
  const color = fit >= 85 ? "var(--color-green-600)" : fit >= 70 ? "var(--color-grey-500)" : "var(--color-yellow-500)";
  if (size === "md") return <span className="ts-md tabular-nums" style={{ color }}>{fit}%</span>;
  return (
    <span className="flex items-center justify-end gap-3" data-tip={`${fit}% fit with your rules and resume`}>
      <span className="h-1 w-[90px] overflow-hidden rounded-full bg-grey-50"><span className="block h-full" style={{ width: `${fit}%`, background: color }} /></span>
      <span className="ts-sm w-9 text-right tabular-nums" style={{ color }}>{fit}%</span>
    </span>
  );
}
/** The square after the company: the worst caveat. Red = a deal-breaker, yellow = worth a look, none = all good. */
const caveat = (m: Match) => m.reasons.some((r) => r.kind === "bad") ? "var(--color-red-500)" : m.reasons.some((r) => r.kind === "warn") ? "var(--color-yellow-400)" : null;
const salaryNum = (s: string | null) => Number(s?.replace(/[^\d.]/g, " ").trim().split(/\s+/)[0] ?? 0) || 0;

function MatchResume({ m }: { m: Match }) {
  const qc = useQueryClient();
  const { resumes, best, of, held } = useMatchResume();
  const r = of(m);
  const change = useMutation({
    mutationFn: (resumeId: string) => api.patchMatch(m.id, { resumeId }),
    onMutate: (resumeId) => qc.setQueryData(["matches"], (old: Match[] | undefined) => old?.map((x) => x.id === m.id ? { ...x, resumeId, resumeWhy: "You picked this one" } : x)),
    onSettled: () => qc.invalidateQueries({ queryKey: ["matches"] }),
  });
  return (
    <PanelSection title="Resume">
      <div className="flex flex-col gap-2">
        <label className="ts-sm relative flex h-[38px] items-center gap-2 rounded-[10px] border border-grey-100 pl-3 pr-8 text-grey-900 hover:border-grey-200 [&>svg]:size-4">
          <span className="flex text-grey-400 [&_svg]:size-4"><I.Document3 /></span>
          <select aria-label="Resume to send" value={r?.id ?? ""} disabled={!resumes?.length} onChange={(e) => { change.mutate(e.target.value); toast(`Iris will send ${rname(resumes?.find((x) => x.id === e.target.value))}`); }}
            className="min-w-0 flex-1 cursor-pointer appearance-none truncate bg-transparent outline-none">
            {resumes?.map((x) => <option key={x.id} value={x.id}>{rname(x)}{x.isActive ? " (default)" : ""}</option>)}
          </select>
          <I.Down className="pointer-events-none absolute right-3 text-grey-500" />
        </label>
        <p className="ts-xs text-grey-400">{best ? m.resumeWhy ?? "Closest fit of your resumes" : "Your default. Iris is set to always send it."}</p>
        {m.resumeGap && (
          <p className={cn("ts-xs flex items-start gap-1.5 rounded-[8px] px-2.5 py-2 [&_svg]:mt-px [&_svg]:size-3.5 [&_svg]:shrink-0", held(m) ? "bg-orange-50 text-orange-600" : "bg-grey-25 text-grey-600")}>
            <I.Warning />
            <span>{m.resumeGap}{held(m) && " Iris won't apply on its own. Apply anyway if you think it fits."}</span>
          </p>
        )}
      </div>
    </PanelSection>
  );
}

function MatchPanel({ m, onClose, onDecide }: { m: Match; onClose: () => void; onDecide: (a: "approve" | "skip" | "undo") => void }) {
  const { held } = useMatchResume();
  // The icons set their own colour inline, so the colour sits on a wrapper: green check, yellow caution, red cross.
  const icon = {
    good: <span className="mt-0.5 flex shrink-0 text-green-600"><I.CheckFill /></span>,
    warn: <span className="mt-0.5 flex shrink-0 text-yellow-500"><I.Warning /></span>,
    bad: <span className="mt-0.5 flex shrink-0 text-red-500"><I.CloseCircle /></span>,
  };
  return (
    <div className="flex flex-col gap-[22px] px-5 py-6">
      <PanelHead logo={<Logo name={m.companyName} url={m.url} />} title={m.title} company={m.companyName} url={m.url} onClose={onClose}>
        <Chip icon={<I.Group />}>{category(m.title)}</Chip>
        <Chip icon={<PlaceIcon label={m.location} />}>{m.location}</Chip>
        <Chip icon={<I.Building />}>{ARR[m.arrangement]}</Chip>
      </PanelHead>
      <Rule />
      <PanelSection title="Details">
        <div className="grid gap-2">
          <Detail icon={<I.Confidence />} label="Confidence"><Confidence fit={m.fit} size="md" /></Detail>
          <Detail icon={<I.History />} label="Posted"><span className="text-grey-300">{ago(m.postedAt)}</span></Detail>
          {m.salary && <Detail icon={<I.SemicircleDash />} label="Salary"><span className="text-grey-800">{m.salary}</span></Detail>}
          <Detail icon={<I.CircleDotDashed />} label="Posting">
            <LinkPill href={m.url} />
          </Detail>
        </div>
      </PanelSection>
      <Rule />
      <MatchResume m={m} />
      <Rule />
      <PanelSection title="The role"><p className="ts-sm text-grey-500">{m.summary}</p></PanelSection>
      <Rule />
      <PanelSection title="Why Iris picked it">
        <ul className="grid gap-2">
          {m.reasons.map((r, i) => <li key={i} className="ts-sm flex items-start gap-2 text-grey-600 [&_svg]:size-4 [&_svg]:shrink-0">{icon[r.kind]}{r.text}</li>)}
        </ul>
      </PanelSection>
      <Rule />
      <div className="flex items-center justify-between gap-3">
        {m.status === "new" ? <>
          <Btn variant="dark" onClick={() => onDecide("approve")}>{held(m) ? "Apply anyway" : "Apply"}</Btn>
          <Btn variant="outline" onClick={() => onDecide("skip")}>Skip</Btn>
        </> : <>
          <span className="ts-sm text-grey-500">{m.status === "approved" ? "Sent to Iris to apply" : "Skipped"}</span>
          <Btn variant="outline" onClick={() => onDecide("undo")}>Undo</Btn>
        </>}
      </div>
    </div>
  );
}

export default function Matches() {
  const { data, isPending } = useQuery({ queryKey: ["matches"], queryFn: api.matches });
  const auto = useQuery({ queryKey: ["autopilot"], queryFn: api.autopilot });
  const decide = useMatchDecision();
  const mr = useMatchResume();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<View>("new");
  const [sort, setSort] = useState<Sort>("fit");
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const openId = params.get("id");

  const all = data ?? [];
  const count = (v: View) => all.filter((m) => m.status === v).length;
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((m) => m.status === view && (!needle || `${m.title} ${m.companyName} ${m.location}`.toLowerCase().includes(needle)))
      .sort((a, b) => sort === "fit" ? b.fit - a.fit : sort === "salary" ? salaryNum(b.salary) - salaryNum(a.salary) : +new Date(b.postedAt) - +new Date(a.postedAt));
  }, [all, view, q, sort]);
  const open = all.find((m) => m.id === openId) ?? null;
  const setOpen = (id: string | null) => setParams((p) => { id ? p.set("id", id) : p.delete("id"); return p; }, { replace: true });

  function act(id: string, action: "approve" | "skip" | "undo") {
    decide.mutate({ id, action });
    if (action === "undo") return;
    const m = all.find((x) => x.id === id);
    toast(action === "approve" ? `Applying to ${m?.companyName}` : `Skipped ${m?.companyName}`, { action: { label: "Undo", onClick: () => decide.mutate({ id, action: "undo" }) } });
  }
  function bulk(action: "approve" | "skip") {
    picked.forEach((id) => decide.mutate({ id, action }));
    toast(`${action === "approve" ? "Applying to" : "Skipped"} ${picked.length} match${picked.length === 1 ? "" : "es"}`);
    setPicked([]);
  }

  const t = auto.data?.targets;
  const more = (xs: string[]) => xs.length > 2 ? `${xs.slice(0, 2).join(", ")} +${xs.length - 2}` : xs.join(", ");

  return (
    <div className="flex min-h-full">
      <div className="min-w-0 flex-1">
        <Page title="Matches" action={<ApplyButton />} className="gap-6">
          {auto.data && t && (
            <AutopilotStrip icon={<I.Autopilot />} action={<Link to="/autopilot"><Btn variant="raised"><I.Settings4 />Edit rules</Btn></Link>}>
              Autopilot {auto.data.lastRunAt ? `checked ${ago(auto.data.lastRunAt)}` : "hasn't run yet"} for{" "}
              <span className="text-grey-900">{t.titles.length ? more(t.titles) : "any role"}</span> in{" "}
              <span className="text-grey-900">{t.locations.length ? more(t.locations) : "any location"}</span>
            </AutopilotStrip>
          )}

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs value={view} onChange={(v) => { setView(v); setPicked([]); }} tabs={[
                { value: "new", label: "To review", count: count("new") }, { value: "approved", label: "Applied", count: count("approved") }, { value: "skipped", label: "Skipped", count: count("skipped") },
              ]} />
              <div className="flex items-center gap-2">
                {picked.length > 0 ? <>
                  <span className="ts-sm text-grey-500">{picked.length} selected</span>
                  {view === "new" && <Btn variant="dark" size="md" onClick={() => bulk("approve")}>Apply to {picked.length}</Btn>}
                  {view === "new" && <Btn variant="outline" size="md" onClick={() => bulk("skip")}>Skip</Btn>}
                  <Btn variant="ghost" size="md" onClick={() => setPicked([])}>Clear</Btn>
                </> : <>
                  {searching
                    ? <label className="ts-sm flex h-[38px] w-[260px] items-center gap-2 rounded-[10px] border border-grey-100 px-3 text-grey-400 focus-within:border-grey-300 [&_svg]:size-5">
                        <I.Search /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => !q && setSearching(false)} placeholder="Search matches…" className="min-w-0 flex-1 bg-transparent text-grey-900 outline-none placeholder:text-grey-400" />
                      </label>
                    : <ToolButton label="Search" onClick={() => setSearching(true)}><I.Search /></ToolButton>}
                  <label className="ts-sm relative flex h-[38px] items-center gap-1.5 rounded-[10px] border border-grey-100 pl-3 pr-8 text-grey-400 [&_svg]:size-4">
                    <I.SortAscending />
                    <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by" className="cursor-pointer appearance-none bg-transparent text-grey-600 outline-none">
                      <option value="fit">Confidence</option><option value="salary">Salary</option><option value="newest">Newest</option>
                    </select>
                    <I.Down className="pointer-events-none absolute right-3" />
                  </label>
                </>}
              </div>
            </div>

            {isPending ? <div className="grid gap-2"><Shimmer className="h-11" />{[0, 1, 2, 3].map((i) => <Shimmer key={i} className="h-[71px]" />)}</div>
              : !rows.length ? (
                <EmptyState art={q ? "pending" : view === "approved" ? "send" : "favorite"}
                  title={q ? "No matches for that search" : view === "new" ? "Nothing to review" : view === "approved" ? "You haven't applied to any matches yet" : "Nothing skipped"}
                  body={q ? "Try a company name or a different role." : view === "new" ? "Autopilot checks for new roles a few times a day. Strong matches show up here first." : view === "approved" ? "Matches you apply to move here, so you can see what Iris sent." : "Matches you skip land here. Iris uses them to learn what you don't want."}
                  action={q ? <Btn variant="outline" size="md" onClick={() => { setQ(""); setSearching(false); }}>Clear search</Btn>
                    : view === "new" ? <Link to="/autopilot"><Btn variant="outline" size="md"><I.Settings4 />Edit rules</Btn></Link>
                    : <Btn variant="outline" size="md" onClick={() => setView("new")}>Back to review</Btn>} />
              ) : (
              <div className="overflow-x-auto">
                <div className="min-w-[1040px]">
                  <TableHead className={COLS}>
                    <Check header label="Select all" checked={picked.length === rows.length} indeterminate={picked.length > 0 && picked.length < rows.length} onChange={(v) => setPicked(v ? rows.map((r) => r.id) : [])} />
                    <span className="px-3">Company</span><span />
                    <span className="px-3 text-right">Location</span>
                    <span className="px-3 text-right">Resume</span>
                    <button type="button" onClick={() => setSort("salary")} className={cn("flex items-center justify-end gap-2 px-3", sort === "salary" && "text-grey-900")}>Salary<I.ArrowDown className="size-4" /></button>
                    <button type="button" onClick={() => setSort("fit")} className={cn("flex items-center justify-end gap-2 px-3", sort === "fit" && "text-grey-900")}>Confidence<I.ArrowDown className="size-4" /></button>
                    <span className="px-3 text-right">Actions</span>
                  </TableHead>
                  {rows.map((m) => {
                    const dot = caveat(m);
                    const sel = picked.includes(m.id);
                    return (
                      <div key={m.id} onClick={() => setOpen(m.id)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setOpen(m.id)}
                        className={cn(COLS, "h-[72px] cursor-pointer border-b border-grey-50 px-2 transition-colors hover:bg-grey-25", openId === m.id && "bg-grey-25")}>
                        <Check label={`Select ${m.title}`} checked={sel} onChange={(v) => setPicked((p) => v ? [...p, m.id] : p.filter((x) => x !== m.id))} />
                        <div className="flex min-w-0 items-center gap-3 px-3"><Logo name={m.companyName} url={m.url} /><JobTitle title={m.title} company={m.companyName} /></div>
                        <span className="grid place-items-center" data-tip={dot ? m.reasons.find((r) => r.kind !== "good")?.text : undefined}>{dot && <Square color={dot} />}</span>
                        <span className={cn("ts-sm flex min-w-0 items-center justify-end gap-2 px-3 [&>svg]:size-4 [&>svg]:shrink-0", m.location ? "text-grey-800 [&>svg]:text-grey-400" : "text-grey-300")}>
                          {m.location ? <PlaceIcon label={m.location} /> : <I.MapPinOff />}<span className="truncate">{m.location || "Not specified"}</span>
                        </span>
                        {(() => { const r = mr.of(m); return (
                          <span className={cn("ts-sm flex min-w-0 items-center justify-end gap-2 px-3 [&_svg]:size-4 [&_svg]:shrink-0", mr.held(m) ? "text-orange-600" : "text-grey-800")}
                            data-tip={mr.held(m) ? m.resumeGap : `${rname(r)}: ${mr.best ? m.resumeWhy ?? "closest fit" : "your default"}`}>
                            <span className={cn("flex", mr.held(m) ? "text-orange-500" : "text-grey-400")}>{mr.held(m) ? <I.Warning /> : <I.Document3 />}</span>
                            <span className="truncate">{mr.held(m) ? "No resume fits" : rname(r)}</span>
                          </span>); })()}
                        <span className={cn("ts-sm truncate px-3 text-right tabular-nums", m.salary ? "text-grey-800" : "text-grey-300")}>{m.salary ?? "Not listed"}</span>
                        <span className="px-3"><Confidence fit={m.fit} /></span>
                        <div className="flex items-center justify-end gap-3 pl-3">
                          {m.status === "new" ? <>
                            <Btn variant="quiet" onClick={(e) => { e.stopPropagation(); act(m.id, "approve"); }}>Apply</Btn>
                            <IconBtn label="Skip" className="size-7 [&_svg]:size-5" onClick={(e) => { e.stopPropagation(); act(m.id, "skip"); }}><I.Close /></IconBtn>
                          </> : <Btn variant="quiet" onClick={(e) => { e.stopPropagation(); act(m.id, "undo"); }}>Undo</Btn>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {!!rows.length && <Footer shown={rows.length} total={rows.length} />}
          </div>
        </Page>
      </div>
      <SidePanel open={!!open} label="Match details">
        {open && <MatchPanel m={open} onClose={() => setOpen(null)} onDecide={(a) => act(open.id, a)} />}
      </SidePanel>
    </div>
  );
}
