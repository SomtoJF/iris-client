// Answer bank in the Section 2 language: topic tabs + search, table rows, and the 440px right panel
// for reading and editing (the same panel Matches, Applications, Inbox and Schedule use).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { api, type Answer } from "@/lib/api";
import { ago, Btn, cn, Detail, EmptyState, Footer, IconBtn, Page, PanelSection, Pill, Rule, SearchBox, Shimmer, SidePanel, Tabs, TableHead, type Tone } from "./ui";
import { Input, Select } from "./form";
import { AnswerBox, prompts } from "./answer-help";
import * as I from "./icons";

const TOPICS = ["Work authorization", "Compensation", "Logistics", "Experience", "Motivation", "Links"];
const SOURCE: Record<Answer["source"], { label: string; tone: Tone }> = { you: { label: "You", tone: "blue" }, profile: { label: "From profile", tone: "grey" }, iris: { label: "Iris drafted", tone: "purple" } };
const COLS = "grid grid-cols-[minmax(0,1fr)_150px_110px_130px] items-center";

function useAnswerMutations() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["answers"] });
  return {
    save: useMutation({ mutationFn: (p: { id: string; answer: string }) => api.saveAnswer(p.id, p.answer), onSuccess: refresh }),
    add: useMutation({ mutationFn: api.addAnswer, onSuccess: refresh }),
    remove: useMutation({ mutationFn: api.deleteAnswer, onSuccess: refresh }),
  };
}

/** Questions nothing in the bank could answer. Orange, like "Needs attention". Answering one also unblocks the application that asked. */
function Missing({ items }: { items: Answer[] }) {
  const { save } = useAnswerMutations();
  const [vals, setVals] = useState<Record<string, string>>({});
  return (
    <section className="flex flex-col gap-2 rounded-[24px] bg-orange-50 p-2">
      <div className="ts-sm flex items-center gap-2 px-4 pb-1 pt-3 text-orange-600 [&_svg]:size-4">
        <I.Alert />{items.length === 1 ? "1 question Iris couldn't answer" : `${items.length} questions Iris couldn't answer`}
      </div>
      {items.map((a) => (
        <form key={a.id} className="flex flex-col gap-2 rounded-[16px] bg-white p-4"
          onSubmit={(e) => { e.preventDefault(); save.mutate({ id: a.id, answer: vals[a.id] }, { onSuccess: () => toast(a.askedBy ? `Saved. Iris is resuming ${a.askedBy}.` : "Saved.") }); }}>
          <div className="ts-sm text-grey-900">{a.question}{a.askedBy && <span className="text-grey-400"> · asked by {a.askedBy}</span>}</div>
          {prompts(a.question)
            ? <AnswerBox label={`Answer to ${a.question}`} question={a.question} value={vals[a.id] ?? ""} onChange={(v) => setVals((x) => ({ ...x, [a.id]: v }))} className="min-h-[60px]"
                action={<Btn type="submit" variant="dark" className="mr-1" disabled={!vals[a.id]?.trim()}>Save</Btn>} />
            : <div className="flex gap-2">
                <Input aria-label={`Answer to ${a.question}`} value={vals[a.id] ?? ""} onChange={(e) => setVals((x) => ({ ...x, [a.id]: e.target.value }))} placeholder="Your answer" />
                <Btn type="submit" variant="dark" size="md" disabled={!vals[a.id]?.trim()}>Save</Btn>
              </div>}
        </form>
      ))}
    </section>
  );
}

/** Read and edit one answer, or write a new one (`a` is null). */
function AnswerPanel({ a, onClose }: { a: Answer | null; onClose: () => void }) {
  const { save, add, remove } = useAnswerMutations();
  const [f, setF] = useState({ category: a?.category ?? TOPICS[0], question: a?.question ?? "", answer: a?.answer ?? "" });
  useEffect(() => setF({ category: a?.category ?? TOPICS[0], question: a?.question ?? "", answer: a?.answer ?? "" }), [a]);
  const changed = a ? f.answer.trim() !== (a.answer ?? "") : !!(f.question.trim() && f.answer.trim());
  const submit = () => a
    ? save.mutate({ id: a.id, answer: f.answer.trim() }, { onSuccess: () => toast("Saved. Every new application uses this.") })
    : add.mutate(f, { onSuccess: () => { toast("Added to your answer bank"); onClose(); } });
  return (
    <div className="flex flex-col gap-[22px] px-5 py-6">
      <div className="flex items-start gap-3">
        <div className="ts-md-bold min-w-0 flex-1 text-grey-900">{a ? a.question : "Add an answer"}</div>
        <IconBtn label="Close" onClick={onClose} className="size-7 [&_svg]:size-5"><I.Close /></IconBtn>
      </div>
      {a && (
        <PanelSection title="Details">
          <div className="grid gap-2">
            <Detail icon={<I.Document3 />} label="Topic"><span className="text-grey-800">{a.category}</span></Detail>
            <Detail icon={<I.Person />} label="Written by"><Pill tone={SOURCE[a.source].tone} icon={a.generated ? <I.Sparkles /> : undefined}>{a.generated ? "Written per job" : SOURCE[a.source].label}</Pill></Detail>
            <Detail icon={<I.Suitcase />} label="Used in"><span className="text-grey-800">{a.usedCount ? `${a.usedCount} application${a.usedCount === 1 ? "" : "s"}` : "Not used yet"}</span></Detail>
            <Detail icon={<I.History />} label="Last used"><span className="text-grey-800">{a.lastUsedAt ? ago(a.lastUsedAt) : "Never"}</span></Detail>
          </div>
        </PanelSection>
      )}
      {!a && <>
        <PanelSection title="Topic"><Select label="Topic" value={f.category} onChange={(category) => setF({ ...f, category })} options={TOPICS.map((c) => ({ value: c, label: c }))} /></PanelSection>
        <PanelSection title="Question">
          <Input value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })} placeholder="Are you willing to work weekends?" />
          <p className="ts-xs text-grey-400">Write it the way forms usually ask it. Iris matches similar wording.</p>
        </PanelSection>
      </>}
      <PanelSection title="Answer">
        <AnswerBox label="Answer" question={f.question} value={f.answer} onChange={(answer) => setF((x) => ({ ...x, answer }))} className="min-h-36" />
      </PanelSection>
      <Rule />
      <div className="flex items-center justify-between gap-3">
        <Btn variant="dark" disabled={!changed || save.isPending || add.isPending} onClick={submit}>{a ? "Save" : "Add answer"}</Btn>
        {a && <Btn variant="danger" onClick={() => remove.mutate(a.id, { onSuccess: () => { toast("Answer removed. Iris will ask next time it comes up."); onClose(); } })}><I.Delete2 />Delete</Btn>}
      </div>
    </div>
  );
}

export default function Answers() {
  const answers = useQuery({ queryKey: ["answers"], queryFn: api.answers });
  const [p, setP] = useSearchParams();
  const [topic, setTopic] = useState("all");
  const [q, setQ] = useState("");
  const openId = p.get("id");
  const setOpen = (id: string | null) => setP((x) => { id ? x.set("id", id) : x.delete("id"); return x; }, { replace: true });

  const all = answers.data ?? [];
  const missing = all.filter((a) => !a.answer);
  const done = all.filter((a) => a.answer);
  const rows = useMemo(() => done.filter((a) => (topic === "all" || a.category === topic)
    && (!q || `${a.question} ${a.answer}`.toLowerCase().includes(q.toLowerCase()))), [done, topic, q]);
  const counts = (t: string) => done.filter((a) => a.category === t).length;
  const open = openId === "new" ? null : all.find((a) => a.id === openId) ?? null;

  return (
    <div className="flex min-h-full">
      <div className="min-w-0 flex-1">
        <Page title="Answer bank" action={<Btn variant="outline" size="md" onClick={() => setOpen("new")}><I.Add />Add answer</Btn>}>
          {answers.isPending ? <div className="grid gap-2"><Shimmer className="h-11" />{[0, 1, 2, 3].map((i) => <Shimmer key={i} className="h-[64px]" />)}</div>
            : !all.length ? (
              <EmptyState art="deliver" title="No saved answers yet" body="When a form asks something your profile doesn't cover, Iris asks you once and keeps the answer here."
                action={<Btn variant="outline" size="md" onClick={() => setOpen("new")}><I.Add />Add your first answer</Btn>} />
            ) : (
              <div className="flex flex-col gap-6">
                {missing.length > 0 && <Missing items={missing} />}
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Tabs value={topic} onChange={setTopic} tabs={[{ value: "all", label: "All", count: done.length }, ...TOPICS.filter(counts).map((t) => ({ value: t, label: t, count: counts(t) }))]} />
                    <SearchBox value={q} onChange={setQ} placeholder="Search questions and answers…" />
                  </div>
                  {!rows.length ? (
                    <EmptyState art="pending" title="Nothing matches that" body="Try other words, or look under All."
                      action={<Btn variant="outline" size="md" onClick={() => { setQ(""); setTopic("all"); }}>Clear</Btn>} />
                  ) : (
                    <div className="overflow-x-auto"><div className="min-w-[760px]">
                      <TableHead className={COLS}><span className="px-3">Question</span><span className="px-3">Written by</span><span className="px-3">Used in</span><span className="px-3 text-right">Last used</span></TableHead>
                      {rows.map((a) => (
                        <div key={a.id} role="button" tabIndex={0} onClick={() => setOpen(a.id)} onKeyDown={(e) => e.key === "Enter" && setOpen(a.id)}
                          className={cn(COLS, "min-h-[64px] cursor-pointer border-b border-grey-50 px-2 py-2.5 transition-colors hover:bg-grey-25", openId === a.id && "bg-grey-25")}>
                          <div className="min-w-0 px-3">
                            <div className="ts-sm truncate text-grey-900">{a.question}</div>
                            <div className="ts-sm truncate text-grey-400">{a.answer}</div>
                          </div>
                          <span className="px-3"><Pill tone={SOURCE[a.source].tone} icon={a.generated ? <I.Sparkles /> : undefined}>{a.generated ? "Per job" : SOURCE[a.source].label}</Pill></span>
                          <span className="ts-sm px-3 tabular-nums text-grey-600">{a.usedCount ? `${a.usedCount} app${a.usedCount === 1 ? "" : "s"}` : "–"}</span>
                          <span className="ts-sm whitespace-nowrap px-3 text-right text-grey-400">{a.lastUsedAt ? ago(a.lastUsedAt) : "Never"}</span>
                        </div>
                      ))}
                    </div></div>
                  )}
                  {!!rows.length && <Footer shown={rows.length} total={done.length} />}
                </div>
              </div>
            )}
        </Page>
      </div>
      <SidePanel open={!!openId && (openId === "new" || !!open)} label="Answer">
        <AnswerPanel key={openId ?? ""} a={open} onClose={() => setOpen(null)} />
      </SidePanel>
    </div>
  );
}
