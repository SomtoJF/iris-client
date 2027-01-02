// Fake endpoints for three proposed features: watching an application live (and stepping in), improving an answer,
// and the salary range on job search. Everything lives in memory, like the rest of the mock.
import * as F from "./fixtures.ts";

// ---------- Live session: Iris fills one form, a field at a time. The page and the fake browser read the same state.
type LiveField = { label: string; value: string; by: "iris" | "you" | null; long: boolean };
type Session = {
  jobId: string; fields: (LiveField & { plan: string })[]; i: number; typed: number; control: "iris" | "you";
  askFirst: boolean; notes: { text: string; at: string }[]; state: "filling" | "review" | "sent"; sendIn: number; last: number;
};
const live = new Map<string, Session>();
const SPEED = 42, PAUSE = 14, REVIEW_MS = 10_000; // characters a second; a beat between fields; time to stop it before it sends
export const resetLive = () => live.clear();

function start(jobId: string): Session {
  const skip = /pronouns|gender|current company/i;
  const fields = F.applicationData.questions.filter((q) => !skip.test(q.question)).map((q) => ({ label: q.question, plan: q.answer, value: "", by: null, long: q.answer.length > 60 }));
  // It opens part-way in, so there's something to look at straight away.
  fields.slice(0, 4).forEach((f) => { f.value = f.plan; (f as LiveField).by = "iris"; });
  return { jobId, fields, i: 4, typed: 0, control: "iris", askFirst: false, notes: [], state: "filling", sendIn: REVIEW_MS, last: Date.now() };
}

function tick(s: Session, onSent: () => void) {
  const now = Date.now(); let ms = Math.min(now - s.last, 4000); s.last = now;
  if (s.control === "you" || s.state === "sent") return;
  let chars = (ms / 1000) * SPEED;
  while (s.state === "filling" && chars > 0) {
    const f = s.fields[s.i];
    if (!f) { s.state = "review"; s.sendIn = REVIEW_MS; return; }
    if (f.by === "you") { s.i++; s.typed = 0; continue; }
    const step = Math.min(chars, f.plan.length + PAUSE - s.typed);
    s.typed += step; chars -= step; f.value = f.plan.slice(0, Math.floor(s.typed));
    if (s.typed >= f.plan.length + PAUSE) { f.value = f.plan; f.by = "iris"; s.i++; s.typed = 0; }
  }
  if (s.state === "review" && !s.askFirst) { s.sendIn -= ms; if (s.sendIn <= 0) { s.state = "sent"; onSent(); } }
}

const view = (s: Session) => ({
  state: s.state, control: s.control, askFirst: s.askFirst, notes: s.notes, current: s.state === "filling" ? s.i : -1,
  sendIn: s.state === "review" && !s.askFirst && s.control === "iris" ? Math.max(0, Math.ceil(s.sendIn / 1000)) : null,
  fields: s.fields.map(({ plan: _p, ...f }) => f),
});

/** What was sent, including anything you changed while watching. */
export const withLiveEdits = <T extends { questions: { question: string; answer: string }[] }>(jobId: string, data: T): T => {
  const s = live.get(jobId); if (!s) return data;
  return { ...data, questions: data.questions.map((q) => ({ ...q, answer: s.fields.find((f) => f.label === q.question)?.value ?? q.answer })) };
};

export function liveSession(job: any, body?: any) {
  let s = live.get(job.id);
  if (!s) { s = start(job.id); live.set(job.id, s); }
  const sent = () => Object.assign(job, { status: "applied", hasApplicationData: true, appliedAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  tick(s, sent);
  if (body && s.state !== "sent") {
    if (body.action === "take") s.control = "you";
    if (body.action === "return") { s.control = "iris"; s.sendIn = REVIEW_MS; }
    if (body.action === "ask") { s.askFirst = !!body.on; s.sendIn = REVIEW_MS; }
    if (body.action === "note" && body.text) s.notes.push({ text: String(body.text), at: new Date().toISOString() });
    if (body.action === "field" && s.fields[body.index]) {
      const f = s.fields[body.index]; f.value = String(body.value ?? ""); f.by = f.value ? "you" : null; if (f.value) f.plan = f.value;
      if (body.index === s.i) s.typed = 0;
      if (!f.value && body.index < s.i) s.i = body.index, s.typed = 0, s.state = "filling";
      if (s.state === "review") s.sendIn = REVIEW_MS;
    }
    if (body.action === "send" && s.fields.every((f) => f.value)) { s.state = "sent"; sent(); }
  }
  return view(s);
}

/** Stands in for the remote browser: the company's own form, following the session. In production this is the Kernel live view URL. */
export const livePage = (job: any) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${esc(job.jobTitle)}</title><style>
*{box-sizing:border-box}body{margin:0;background:#fff;color:#1b1b1f;font:15px/1.5 Georgia,"Times New Roman",serif}
main{max-width:620px;margin:0 auto;padding:40px 28px 80px}h1{font-size:28px;line-height:1.2;margin:0 0 4px}p.c{margin:0 0 32px;color:#666}
label{display:block;margin:0 0 20px;font:600 13px/1.4 Arial,sans-serif}input,textarea{display:block;width:100%;margin-top:6px;padding:9px 11px;border:1px solid #bbb;border-radius:4px;font:14px/1.5 Arial,sans-serif;color:#111;background:#fff;resize:vertical}
textarea{min-height:110px}.on input,.on textarea{border-color:#865cff;box-shadow:0 0 0 3px #f0ebff}
button{padding:11px 20px;border:0;border-radius:4px;background:#1b1b1f;color:#fff;font:600 14px Arial,sans-serif}.done{padding:80px 0;text-align:center}
</style><main><h1>${esc(job.jobTitle)}</h1><p class="c">${esc(job.companyName)}</p><form></form></main><script>
const api=${JSON.stringify(`/__mock/jobs/${encodeURIComponent(job.id)}/live`)},form=document.querySelector("form");let built=false,last=-2;
const post=(b)=>fetch(api,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(b)});
form.onsubmit=(e)=>{e.preventDefault();post({action:"send"})};
async function sync(){try{const s=(await(await fetch(api)).json()).data;
 if(s.state==="sent"){document.querySelector("main").innerHTML='<div class="done"><h1>Thanks for applying</h1><p class="c">We have received your application.</p></div>';return}
 if(!built){built=true;s.fields.forEach((f,i)=>{const l=document.createElement("label");l.append(f.label);const x=document.createElement(f.long?"textarea":"input");x.oninput=()=>{x.dirty=Date.now();clearTimeout(x.t);x.t=setTimeout(()=>post({action:"field",index:i,value:x.value}),250)};l.append(x);form.append(l)});const b=document.createElement("button");b.textContent="Submit application";form.append(b)}
 [...form.querySelectorAll("label")].forEach((l,i)=>{const x=l.lastChild,f=s.fields[i];if(!(x.dirty&&Date.now()-x.dirty<1200)&&x.value!==f.value)x.value=f.value;x.readOnly=s.control!=="you";l.className=i===s.current&&s.control==="iris"?"on":""});
 if(s.current!==last){last=s.current;const el=s.current<0?form.lastChild:form.children[s.current];if(s.control==="iris"&&el)el.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}
}catch{}setTimeout(sync,350)}sync();</script></html>`;
const esc = (s: string) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// ---------- Improve an answer. Only rewords what the person wrote: a stand-in for the model, with the same rule the model needs.
const FILLER = /\b(?:um+|uh+|basically|actually|kind of|kinda|sort of|sorta|you know|i guess|i mean|or something|and stuff|stuff like that|honestly|literally|just|really)\b,?\s*/gi;
const APOS: Record<string, string> = { dont: "don't", cant: "can't", wont: "won't", didnt: "didn't", im: "I'm", ive: "I've", id: "I'd", thats: "that's", wasnt: "wasn't", couldnt: "couldn't" };
const FORMAL: [RegExp, string][] = [[/\bcan't\b/gi, "cannot"], [/\bwon't\b/gi, "will not"], [/n't\b/gi, " not"], [/\bI'm\b/g, "I am"], [/'ve\b/gi, " have"], [/'ll\b/gi, " will"], [/\bI'd\b/g, "I would"], [/\bit's\b/gi, "it is"], [/\bthat's\b/gi, "that is"], [/\ba lot of\b/gi, "many"], [/\bpeople loved\b/gi, "people valued"]];
const cap = (s: string) => s.replace(/^(\s*)([a-z])/, (_m, a, b) => a + b.toUpperCase());
const stop = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
function tidy(raw: string) {
  const s = raw.trim().replace(/^(?:(?:yeah|yes|well|ok|okay|so)\b,?\s+)+/i, "").replace(FILLER, "").replace(/\b(dont|cant|wont|didnt|im|ive|thats|wasnt|couldnt)\b/gi, (w) => APOS[w.toLowerCase()]).replace(/\bi\b/g, "I")
    .replace(/,?\s+(?:and|so) then\s+/gi, ". Then ").replace(/\s+([,.!?])/g, "$1").replace(/,\s*\./g, ".").replace(/\s+/g, " ").trim();
  return s.split(/(?<=[.!?])\s+/).filter(Boolean).map((x) => stop(cap(x.replace(/[,\s]+$/, "")))).join(" ");
}
export function improve({ question = "", answer = "", points = [], style = "clearer" }: { question?: string; answer?: string; points?: string[]; style?: string }) {
  const said = points.map((p) => p.trim()).filter(Boolean);
  let out = said.length ? said.map(tidy).join(" ") : tidy(answer);
  if (style === "shorter") {
    out = out.replace(/\s*\([^)]*\)/g, "");
    const all = out.split(/(?<=[.!?])\s+/); if (all.length > 1) out = all.slice(0, Math.max(1, Math.ceil(all.length / 2))).join(" ");
  }
  if (style === "formal") for (const [a, b] of FORMAL) out = out.replace(a, b);
  const story = /describe|tell us|example|experience|project|shipped|built/i.test(question);
  const tip = story && !/\d/.test(out) ? "Add a number if you have one, like how many people used it." : out.split(" ").length < 6 && story ? "One example would make this stronger." : null;
  return { answer: cap(out), tip };
}

// ---------- Salary range on search. Overlap counts as a match; roles that don't list pay stay in.
const RATE: Record<string, number> = { USD: 1, EUR: 1.1, GBP: 1.27, CAD: 0.73, AUD: 0.66, NGN: 0.00065 };
export function withinSalary<T extends { pay?: [number, number, string] | null }>(jobs: T[], min?: number | null, max?: number | null, currency = "USD") {
  if (min == null && max == null) return jobs;
  const usd = (n: number, c: string) => n * (RATE[c] ?? 1);
  return jobs.filter((j) => !j.pay || ((max == null || usd(j.pay[0], j.pay[2]) <= usd(max, currency)) && (min == null || usd(j.pay[1], j.pay[2]) >= usd(min, currency))));
}
