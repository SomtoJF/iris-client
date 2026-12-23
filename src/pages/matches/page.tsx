import dayjs from "@/lib/dayjs";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import * as I from "@/components/redesign/icons";
import { category } from "@/components/redesign/format";
import {
  AutopilotStrip, Btn, BtnLink, Check, Chip, Detail, EmptyState, Footer, IconBtn, JobTitle, LinkPill, Logo,
  Page, PanelHead, PanelSection, ResponsivePanel, Rule, SearchBox, Square, TableHead, Tabs,
} from "@/components/redesign/ui";
import { usePageTitle } from "@/hooks/page-title";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/zustand/userstore";
import { ARRANGEMENTS, MATCHES, useDemoSession, useDemoStore, type Match, type MatchStatus } from "../autopilot/demo";

type Sort = "fit" | "salary" | "newest";
type Decide = (ids: string[], status: MatchStatus) => void;

const COLUMNS = "grid grid-cols-[38px_minmax(220px,1.7fr)_34px_minmax(140px,1fr)_minmax(150px,1fr)_minmax(150px,1fr)_132px] items-center";
const salaryAmount = (value: string | null) => Number(value?.match(/\d+/)?.[0] ?? 0);

function Confidence({ fit, size = "sm" }: { fit: number; size?: "sm" | "md" }) {
  const color = fit >= 85 ? "var(--color-green-600)" : fit >= 70 ? "var(--color-grey-500)" : "var(--color-yellow-500)";
  if (size === "md") return <span className="ts-md tabular-nums" style={{ color }}>{fit}%</span>;
  return (
    <span className="flex items-center justify-end gap-3" title={`${fit}% fit with your rules and resume`}>
      <span className="h-1 w-[90px] overflow-hidden rounded-full bg-grey-50">
        <span className="block h-full" style={{ width: `${fit}%`, background: color }} />
      </span>
      <span className="ts-sm w-9 text-right tabular-nums" style={{ color }}>{fit}%</span>
    </span>
  );
}

function MatchPanel({ match, onClose, decide }: { match: Match; onClose: () => void; decide: Decide }) {
  const reasonIcons = {
    good: <I.CheckFill className="text-green-600" />,
    warn: <I.Warning className="text-orange-500" />,
    bad: <I.CloseCircle className="text-red-600" />,
  };
  return (
    <div className="flex flex-col gap-[22px] px-5 py-6">
      <PanelHead logo={<Logo name={match.companyName} domain={match.domain} />} title={match.title} company={match.companyName} onClose={onClose}>
        <Chip icon={<I.Group />}>{category(match.title)}</Chip>
        <Chip icon={<I.Location />}>{match.location}</Chip>
        <Chip icon={<I.Building />}>{ARRANGEMENTS.find((option) => option.value === match.arrangement)?.label}</Chip>
      </PanelHead>
      <Rule />
      <PanelSection title="Details">
        <div className="grid gap-2">
          <Detail icon={<I.Confidence />} label="Confidence"><Confidence fit={match.fit} size="md" /></Detail>
          <Detail icon={<I.History />} label="Posted"><span className="text-grey-300">{match.postedAt && dayjs(match.postedAt).fromNow()}</span></Detail>
          {match.salary && <Detail icon={<I.SemicircleDash />} label="Salary"><span className="text-grey-800">{match.salary}</span></Detail>}
          <Detail icon={<I.CircleDotDashed />} label="Posting"><LinkPill href={match.url} /></Detail>
        </div>
      </PanelSection>
      <Rule />
      <PanelSection title="The role"><p className="ts-sm text-grey-500">{match.summary}</p></PanelSection>
      <Rule />
      <PanelSection title="Why Iris picked it">
        <ul className="grid gap-2">
          {match.reasons.map((reason) => (
            <li key={reason.text} className="ts-sm flex items-start gap-2 text-grey-500 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0">
              {reasonIcons[reason.kind]}{reason.text}
            </li>
          ))}
        </ul>
      </PanelSection>
      <Rule />
      <div className="flex items-center justify-between gap-3">
        {match.status === "new" ? <>
          <Btn variant="dark" onClick={() => decide([match.id], "approved")}>Apply</Btn>
          <Btn variant="outline" onClick={() => decide([match.id], "skipped")}>Skip</Btn>
        </> : <>
          <span className="ts-sm text-grey-500">{match.status === "approved" ? "Applied in this preview" : "Skipped"}</span>
          <Btn variant="outline" onClick={() => decide([match.id], "new")}>Undo</Btn>
        </>}
      </div>
    </div>
  );
}

function MatchRow({ match, selected, open, onSelect, onOpen, decide }: {
  match: Match; selected: boolean; open: boolean; onSelect: (checked: boolean) => void; onOpen: () => void; decide: Decide;
}) {
  const caveat = match.reasons.find((reason) => reason.kind === "bad") ?? match.reasons.find((reason) => reason.kind === "warn");

  return (
    <div className={cn(COLUMNS, "h-[72px] border-b border-grey-50 px-2 transition-colors hover:bg-grey-25", open && "bg-grey-25")}>
      <Check label={`Select ${match.title} at ${match.companyName}`} checked={selected} onChange={onSelect} />
      <button type="button" onClick={onOpen}
        className="flex h-full min-w-0 cursor-pointer items-center gap-3 px-3 text-left">
        <Logo name={match.companyName} domain={match.domain} />
        <JobTitle title={match.title} company={match.companyName} />
      </button>
      <span className="grid place-items-center" title={caveat?.text}>
        {caveat && <Square color={caveat.kind === "bad" ? "var(--color-red-500)" : "var(--color-yellow-400)"} />}
      </span>
      <span className="ts-sm flex min-w-0 items-center justify-end gap-2 px-3 text-grey-800">
        <I.Location className="size-4 shrink-0 text-grey-400" /><span className="truncate">{match.location}</span>
      </span>
      <span className={cn("ts-sm truncate px-3 text-right tabular-nums", match.salary ? "text-grey-800" : "text-grey-300")}>{match.salary ?? "Not listed"}</span>
      <span className="px-3"><Confidence fit={match.fit} /></span>
      <div className="flex items-center justify-end gap-3 pl-3">
        {match.status === "new" ? <>
          <Btn onClick={() => decide([match.id], "approved")}>Apply</Btn>
          <IconBtn label="Skip" className="size-7 [&_svg]:size-5" onClick={() => decide([match.id], "skipped")}><I.Close /></IconBtn>
        </> : <Btn onClick={() => decide([match.id], "new")}>Undo</Btn>}
      </div>
    </div>
  );
}

function MatchesTable({ rows, picked, openId, sort, onSort, onPick, onOpen, decide }: {
  rows: Match[]; picked: string[]; openId: string | null; sort: Sort;
  onSort: (sort: Sort) => void; onPick: (picked: string[]) => void; onOpen: (id: string) => void; decide: Decide;
}) {
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[900px]">
        <TableHead className={COLUMNS}>
          <Check header label="Select all" checked={picked.length === rows.length} indeterminate={picked.length > 0 && picked.length < rows.length}
            onChange={(checked) => onPick(checked ? rows.map((row) => row.id) : [])} />
          <span className="px-3">Company</span><span />
          <span className="px-3 text-right">Location</span>
          <button type="button" onClick={() => onSort("salary")} className={cn("flex items-center justify-end gap-2 px-3", sort === "salary" && "text-grey-900")}>Salary<I.ArrowDown className="size-4" /></button>
          <button type="button" onClick={() => onSort("fit")} className={cn("flex items-center justify-end gap-2 px-3", sort === "fit" && "text-grey-900")}>Confidence<I.ArrowDown className="size-4" /></button>
          <span className="px-3 text-right">Actions</span>
        </TableHead>
        {rows.map((match) => (
          <MatchRow key={match.id} match={match} selected={picked.includes(match.id)} open={openId === match.id}
            onSelect={(checked) => onPick(checked ? [...picked, match.id] : picked.filter((id) => id !== match.id))}
            onOpen={() => onOpen(match.id)} decide={decide} />
        ))}
      </div>
    </div>
  );
}

function NoMatches({ searching, view, onClearSearch, onReset }: {
  searching: boolean; view: MatchStatus; onClearSearch: () => void; onReset: () => void;
}) {
  if (searching) return (
    <EmptyState art="pending" title="No matches for that search" body="Try a company name or a different role."
      action={<Btn variant="outline" size="md" onClick={onClearSearch}>Clear search</Btn>} />
  );
  if (view === "new") return (
    <EmptyState art="favorite" title="Nothing to review" body="Autopilot checks for new roles a few times a day. Strong matches show up here first."
      action={<BtnLink to="/autopilot" variant="outline" size="md"><I.Settings4 />Edit rules</BtnLink>} />
  );
  return (
    <EmptyState art={view === "approved" ? "send" : "favorite"}
      title={view === "approved" ? "You haven't applied to any matches yet" : "Nothing skipped"}
      body={view === "approved" ? "Matches you apply to move here, so you can see what Iris sent." : "Matches you skip land here. Iris uses them to learn what you don't want."}
      action={<Btn variant="outline" size="md" onClick={onReset}>Back to review</Btn>} />
  );
}

function summarize(values: string[], fallback: string) {
  if (!values.length) return fallback;
  const visible = values.slice(0, 2).join(", ");
  return values.length > 2 ? `${visible} +${values.length - 2}` : visible;
}

function sortMatches(a: Match, b: Match, sort: Sort) {
  if (sort === "fit") return b.fit - a.fit;
  if (sort === "salary") return salaryAmount(b.salary) - salaryAmount(a.salary);
  return Date.parse(b.postedAt) - Date.parse(a.postedAt);
}

function Matches({ userId }: { userId: string }) {
  const { enabled, rules, decisions } = useDemoSession(userId);
  const updateSession = useDemoStore((state) => state.updateSession);
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<MatchStatus>("new");
  const [sort, setSort] = useState<Sort>("fit");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

  const all = MATCHES.map((match) => ({ ...match, status: decisions[match.id] ?? match.status }));
  const count = (status: MatchStatus) => all.filter((match) => match.status === status).length;
  const needle = query.trim().toLowerCase();
  const rows = all.filter((match) => match.status === view && `${match.title} ${match.companyName} ${match.location}`.toLowerCase().includes(needle))
    .sort((a, b) => sortMatches(a, b, sort));
  const open = all.find((match) => match.id === params.get("id"));

  function setOpen(id: string | null) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (id) next.set("id", id);
      else next.delete("id");
      return next;
    }, { replace: true });
  }

  function changeSearch(value: string) {
    setQuery(value);
    setPicked([]);
  }

  function changeView(status: MatchStatus) {
    setView(status);
    setPicked([]);
  }

  const decide: Decide = (ids, status) => {
    updateSession(userId, (session) => ({
      ...session, decisions: { ...session.decisions, ...Object.fromEntries(ids.map((id) => [id, status])) },
    }));
    setPicked((current) => current.filter((id) => !ids.includes(id)));
    if (status === "new") return;

    const company = all.find((match) => match.id === ids[0])?.companyName;
    const subject = ids.length === 1 ? company : `${ids.length} matches`;
    toast(status === "approved" ? `Applied to ${subject} in this preview` : `Skipped ${subject}`, {
      action: {
        label: "Undo",
        onClick: () => updateSession(userId, (session) => {
          const decisions = { ...session.decisions };
          for (const id of ids) {
            if (decisions[id] === status) delete decisions[id];
          }
          return { ...session, decisions };
        }),
      },
    });
  };

  return (
    <div className="flex min-h-full">
      <div className="min-w-0 flex-1">
        <Page title="Matches" className="gap-6" action={<Btn variant="dark" size="md" onClick={() => toast("Choose a match below to try applying.")}><I.Add />Apply</Btn>}>
          <AutopilotStrip icon={<I.Autopilot />} action={<BtnLink to="/autopilot" variant="raised"><I.Settings4 />Edit rules</BtnLink>}>
            {enabled ? "Autopilot checked 1 hour ago" : "Autopilot is paused"} for{" "}
            <span className="text-grey-900">{summarize(rules.targets.titles, "any role")}</span> in{" "}
            <span className="text-grey-900">{summarize(rules.targets.locations, "any location")}</span>
          </AutopilotStrip>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs value={view} onChange={changeView} tabs={[
                { value: "new", label: "To review", count: count("new") },
                { value: "approved", label: "Applied", count: count("approved") },
                { value: "skipped", label: "Skipped", count: count("skipped") },
              ]} />
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                {picked.length > 0 ? <>
                  <span className="ts-sm text-grey-500">{picked.length} selected</span>
                  {view === "new" && <Btn variant="dark" size="md" onClick={() => decide(picked, "approved")}>Apply to {picked.length}</Btn>}
                  {view === "new" && <Btn variant="outline" size="md" onClick={() => decide(picked, "skipped")}>Skip</Btn>}
                  <Btn variant="ghost" size="md" onClick={() => setPicked([])}>Clear</Btn>
                </> : <>
                  <SearchBox value={query} onChange={changeSearch} placeholder="Search matches…" />
                  <label className="ts-sm relative flex h-[38px] items-center gap-1.5 rounded-[10px] border border-grey-100 pl-3 pr-8 text-grey-400 [&_svg]:size-4">
                    <I.SortAscending />
                    <select value={sort} onChange={(event) => setSort(event.target.value as Sort)} aria-label="Sort by"
                      className="cursor-pointer appearance-none bg-transparent text-grey-600 outline-none">
                      <option value="fit">Confidence</option><option value="salary">Salary</option><option value="newest">Newest</option>
                    </select>
                    <I.Down className="pointer-events-none absolute right-3" />
                  </label>
                </>}
              </div>
            </div>

            {rows.length ? <>
              <MatchesTable rows={rows} picked={picked} openId={open?.id ?? null} sort={sort} onSort={setSort}
                onPick={setPicked} onOpen={setOpen} decide={decide} />
              <Footer shown={rows.length} total={rows.length} />
            </> : (
              <NoMatches searching={Boolean(needle)} view={view} onClearSearch={() => changeSearch("")} onReset={() => changeView("new")} />
            )}
          </div>
        </Page>
      </div>
      <ResponsivePanel open={Boolean(open)} label="Match details" onClose={() => setOpen(null)}>
        {open && <MatchPanel match={open} onClose={() => setOpen(null)} decide={decide} />}
      </ResponsivePanel>
    </div>
  );
}

export default function MatchesPage() {
  usePageTitle("Matches");
  const userId = useUserStore((state) => state.user?.id);
  return userId ? <Matches key={userId} userId={userId} /> : null;
}
