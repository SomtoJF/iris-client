// Find jobs in the Section 2 language: one 38px search row, recent searches as chips,
// results as the same table the other pages use (checkbox, logo, title over company, row action).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, type DiscoveredJob } from "@/lib/api";
import { ago, Btn, category, Check, cn, EmptyState, JobTitle, Logo, Page, Shimmer, TableHead, LinkPill } from "./ui";
import { Select } from "./form";
import * as I from "./icons";
import { SuggestInput } from "./pickers";
import { describePlace, JOB_TITLES, PLACES, PlaceIcon, POPULAR_PLACES, POPULAR_TITLES } from "./places";

type Range = "any" | "week" | "month";
const cutoff = (r: Range) => (r === "any" ? null : new Date(Date.now() - (r === "week" ? 7 : 30) * 864e5).toISOString().slice(0, 10));
const COLS = "grid grid-cols-[38px_minmax(0,1fr)_200px_120px_120px] items-center";

export default function JobSearch() {
  const qc = useQueryClient();
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [range, setRange] = useState<Range>("any");
  const [sel, setSel] = useState<string[]>([]);
  const [applied, setApplied] = useState<string[]>([]);
  const [applying, setApplying] = useState<string[]>([]);
  const history = useQuery({ queryKey: ["search-history"], queryFn: api.searchHistory });

  const search = useMutation({
    mutationFn: (b: { searchQuery: string; location: string; dateCutoff: string | null }) => api.search(b),
    onSuccess: () => { setSel([]); qc.invalidateQueries({ queryKey: ["search-history"] }); },
    onError: () => toast.error("Search didn't go through. Try again."),
  });

  function run(e?: FormEvent, q = query, loc = location) {
    e?.preventDefault();
    if (!q.trim()) return toast("What kind of role are you after?");
    search.mutate({ searchQuery: q.trim(), location: loc.trim(), dateCutoff: cutoff(range) });
  }

  async function apply(jobs: DiscoveredJob[]) {
    setApplying((a) => [...a, ...jobs.map((j) => j.url)]);
    const res = await Promise.allSettled(jobs.map((j) => api.apply(j.url)));
    const ok = jobs.filter((_, i) => res[i].status === "fulfilled").map((j) => j.url);
    setApplied((a) => [...a, ...ok]); setApplying((a) => a.filter((u) => !jobs.some((j) => j.url === u))); setSel([]);
    qc.invalidateQueries({ queryKey: ["jobs"] });
    ok.length ? toast(ok.length === 1 ? "Iris is applying" : `Iris is applying to ${ok.length} roles`) : toast.error("Couldn't start those applications");
  }

  const results = search.data ?? [];
  const open = results.filter((j) => !j.applied && !applied.includes(j.url));
  const allOn = open.length > 0 && open.every((j) => sel.includes(j.url));

  return (
    <Page title="Find jobs">
      <div className="flex flex-col gap-3">
        <form onSubmit={run} className="grid gap-2 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_150px_auto]">
          <SuggestInput leading={<I.Search />} label="Role" value={query} onChange={setQuery} placeholder="Role, e.g. Product Designer" options={JOB_TITLES} popular={POPULAR_TITLES} describe={category} />
          <SuggestInput leading={<I.Location />} label="Location" value={location} onChange={setLocation} placeholder="Anywhere, a country or a city" options={PLACES} popular={POPULAR_PLACES} icon={(v) => <PlaceIcon label={v} />} describe={describePlace} />
          <Select aria-label="Posted" value={range} onChange={(e) => setRange(e.target.value as Range)}>
            <option value="any">Any time</option><option value="week">Past week</option><option value="month">Past month</option>
          </Select>
          <Btn type="submit" variant="dark" size="md" disabled={search.isPending}>{search.isPending ? <I.Loading className="animate-spin" /> : <I.Search />}Search</Btn>
        </form>
        <div className="flex min-h-8 flex-wrap items-center gap-2">
          <span className="ts-sm mr-1 inline-flex items-center gap-1.5 text-grey-400 [&_svg]:size-4"><I.History />Recent</span>
          {history.isPending ? [0, 1, 2].map((i) => <Shimmer key={i} className="h-8 w-32" />)
            : history.data?.length ? history.data.slice(0, 5).map((h) => (
              <button key={h.requestedAt + h.searchQuery} type="button" data-tip={`Searched ${ago(h.requestedAt)}`}
                onClick={() => { setQuery(h.searchQuery); setLocation(h.location); run(undefined, h.searchQuery, h.location); }}
                className="ts-sm inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-grey-100 px-2.5 text-grey-600 transition-colors hover:bg-grey-25 hover:text-grey-900">
                {h.searchQuery}{h.location && <span className="text-grey-400">· {h.location}</span>}
              </button>
            )) : <span className="ts-sm text-grey-400">Your searches will show up here.</span>}
        </div>
      </div>

      {search.isPending ? <div className="grid gap-2"><Shimmer className="h-11" />{[0, 1, 2, 3, 4].map((i) => <Shimmer key={i} className="h-[64px]" />)}</div>
        : search.isSuccess && !results.length ? (
          <EmptyState art="pending" title="No roles found" body="Try a broader title, a different city, or a longer date range." />
        ) : search.isSuccess ? (
          <div className="flex flex-col gap-3">
            <div className="flex min-h-[38px] flex-wrap items-center justify-between gap-3">
              <span className="ts-sm text-grey-500">{results.length} roles{sel.length ? ` · ${sel.length} selected` : ""}</span>
              {sel.length > 0 && <div className="flex gap-2">
                <Btn variant="outline" size="md" onClick={() => setSel([])}>Clear</Btn>
                <Btn variant="dark" size="md" onClick={() => apply(results.filter((j) => sel.includes(j.url)))}>Apply to {sel.length}</Btn>
              </div>}
            </div>
            <div className="overflow-x-auto"><div className="min-w-[640px]">
              <TableHead className={COLS}>
                <Check header label="Select all" checked={allOn} indeterminate={!allOn && sel.length > 0} onChange={(v) => setSel(v ? open.map((j) => j.url) : [])} />
                <span className="px-3">Role</span><span className="px-3">Posting</span><span className="px-3">Posted</span><span />
              </TableHead>
              {results.map((j) => {
                const done = j.applied || applied.includes(j.url);
                const busy = applying.includes(j.url);
                return (
                  <div key={j.url} className={cn(COLS, "h-[64px] border-b border-grey-50 px-2 transition-colors hover:bg-grey-25")}>
                    {done ? <span /> : <Check label={`Select ${j.title} at ${j.companyName}`} checked={sel.includes(j.url)} onChange={(v) => setSel((s) => (v ? [...s, j.url] : s.filter((u) => u !== j.url)))} />}
                    <div className="flex min-w-0 items-center gap-3 px-3">
                      <Logo name={j.companyName} url={j.url} />
                      <JobTitle title={j.title} company={j.companyName} />
                    </div>
                    <span className="min-w-0 px-3"><LinkPill href={j.url} /></span>
                    <span className="ts-sm px-3 text-grey-400">{ago(j.datePosted)}</span>
                    <span className="flex justify-end px-1">
                      {done ? <span className="ts-sm inline-flex items-center gap-1.5 text-green-600 [&_svg]:size-4"><I.CheckCircle />Applying</span>
                        : <Btn variant="quiet" disabled={busy} onClick={() => apply([j])}>{busy ? "Starting…" : "Apply"}</Btn>}
                    </span>
                  </div>
                );
              })}
            </div></div>
          </div>
        ) : (
          <EmptyState art="favorite" title="Search for your next role" body="Iris looks across job boards. Pick the ones you like and apply to all of them at once." />
        )}
    </Page>
  );
}
