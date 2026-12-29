// Vite plugin: a fake iris-api served at /__mock.
// Nothing here touches the real backend; state lives in memory and resets on restart.
import type { IncomingMessage, ServerResponse } from "node:http";
import * as F from "./fixtures.ts";
import { improve, livePage, liveSession, resetLive, withinSalary, withLiveEdits } from "./mock-extras.ts";

type DataState = "filled" | "empty" | "loading";
type Session = "loggedOut" | "needsResume" | "needsProfile" | "complete";

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

const lab = {
  data: "filled" as DataState,
  session: "complete" as Session,
  afterLogin: "complete" as Session,
  latency: 450,
  // Who signed up, so onboarding greets them by name. Null = Ada, the demo account.
  who: null as null | { firstName: string; lastName: string; email: string },
};

let db = seed("filled");
function seed(d: DataState) {
  const filled = d !== "empty";
  return {
    resumes: filled ? clone(F.resumes) : [],
    jobs: filled ? clone(F.jobApplications) : [],
    letters: filled ? clone(F.coverLetters) : [],
    discovered: filled ? clone(F.discoveredJobs) : [],
    history: filled ? clone(F.searchHistory) : [],
    profile: filled ? clone(F.profile) : null,
    issues: filled ? clone(F.issues) : [],
    comments: filled ? clone(F.issueComments) : [],
    costs: filled ? clone(F.costRecords) : [],
    autopilot: clone(filled ? F.autopilot : F.emptyAutopilot),
    matches: filled ? clone(F.matches) : [],
    answers: filled ? clone(F.answers) : [],
    inbox: { connection: filled ? clone(F.inboxConnection) : null, messages: filled ? clone(F.inboxMessages) : [] } as { connection: any; messages: any[] },
    interviews: filled ? clone(F.interviews) : [],
    billing: clone(filled ? F.billing : F.freeBilling) as any,
    // proposed: calendar connection, so interviews land in your calendar
    calendar: (filled ? { provider: "google", email: "ada.okafor@gmail.com", connectedAt: new Date(Date.now() - 20 * 864e5).toISOString(), addInterviews: true } : null) as any,
  };
}

// A new user's profile: every field present but unanswered.
const blankProfile = {
  id: "jap_new", firstName: "", lastName: "", email: "", phone: "", address: "", city: "", state: "", zip: "",
  countryOfResidence: "", isVeteran: false, countriesOfCitizenship: [], gender: "", dateOfBirth: "",
  salaryMin: null, salaryMax: null, salaryCurrency: "USD", ethnicity: "", isOpenToRelocating: null,
  noticePeriodDays: null, preferredWorkingArrangement: [], languageProficiencies: [], linkedinUrl: "", portfolioLink: null,
};

const hanging = new Set<ServerResponse>();
const streams = new Set<ServerResponse>();

function user() {
  return {
    ...F.baseUser, ...lab.who,
    isResumeOnboardingComplete: lab.session === "needsProfile" || lab.session === "complete",
    isOnboardingComplete: lab.session === "complete",
  };
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<any> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const raw = Buffer.concat(chunks).toString("utf8");
  if ((req.headers["content-type"] ?? "").includes("application/json")) {
    try { return JSON.parse(raw); } catch { return {}; }
  }
  return { raw };
}

function page<T>(rows: T[], q: URLSearchParams) {
  const p = Number(q.get("page") ?? 1);
  const l = Number(q.get("limit") ?? 10);
  return { total: rows.length, page: p, limit: l, data: rows.slice((p - 1) * l, p * l) };
}

const like = (s: string, q: string | null) => !q || s.toLowerCase().includes(q.toLowerCase());

// Requests that always answer, so the shell can still move between screens while "loading".
const alwaysAnswer = new Set(["GET /me", "POST /login", "POST /signup", "POST /auth/google", "POST /logout", "POST /demo-login", "GET /lab-data", "POST /lab-data"]);

async function handleApi(req: IncomingMessage, res: ServerResponse, url: URL) {
  const p = url.pathname.replace(/^\/__mock/, "") || "/";
  const q = url.searchParams;
  const m = req.method ?? "GET";
  const key = `${m} ${p}`;

  if (p === "/realtime/events") {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
    res.write(": connected\n\n");
    streams.add(res);
    req.on("close", () => streams.delete(res));
    return;
  }

  if (lab.data === "loading" && !alwaysAnswer.has(key)) {
    hanging.add(res);
    req.on("close", () => hanging.delete(res));
    return;
  }

  const body = m === "GET" || m === "DELETE" ? {} : await readBody(req);

  // ---- proposed: watch an application live and step in. Answered without the fake latency, since it's polled.
  const lv = p.match(/^\/jobs\/([^/]+)\/live$/) ?? p.match(/^\/live-page\/([^/]+)$/);
  if (lv) {
    const j = db.jobs.find((x) => x.id === decodeURIComponent(lv[1]));
    if (!j) return send(res, 404, { error: "That application isn't here any more." });
    if (p.startsWith("/live-page")) { res.setHeader("Content-Type", "text/html"); return res.end(livePage(j)); }
    return send(res, 200, { data: liveSession(j, m === "POST" ? body : undefined) });
  }
  await new Promise((r) => setTimeout(r, alwaysAnswer.has(key) ? 120 : lab.latency));

  // ---- auth
  if (key === "GET /me") return lab.session === "loggedOut" ? send(res, 401, { error: "unauthorized" }) : send(res, 200, { data: user() });
  if (key === "POST /login") { lab.session = lab.afterLogin; lab.afterLogin = "complete"; return send(res, 200, { data: user() }); }
  // A new account starts with nothing in it, whatever sample data the lab was showing.
  if (key === "POST /signup") { fresh({ firstName: body.firstName, lastName: body.lastName, email: body.email }); lab.afterLogin = "needsResume"; return send(res, 201, { message: "ok" }); }
  if (key === "POST /auth/google") {
    if (body.intent === "signup") { fresh({ firstName: "Ada", lastName: "Okafor", email: "ada.okafor@gmail.com" }); lab.session = "needsResume"; }
    else { lab.session = lab.afterLogin; lab.afterLogin = "complete"; }
    return send(res, 200, { data: user() });
  }
  // Demo sign-in: always a fully set-up account, whatever state the lab was left in.
  if (key === "POST /demo-login") { lab.who = null; lab.session = "complete"; lab.afterLogin = "complete"; return send(res, 200, { data: user() }); }
  if (key === "GET /lab-data") return send(res, 200, { data: lab.data });
  if (key === "POST /lab-data") {
    if (body.data === "filled" || body.data === "empty") setLab({ data: body.data });
    return send(res, 200, { data: lab.data });
  }
  if (key === "POST /logout") { lab.session = "loggedOut"; return send(res, 200, {}); }
  if (key === "POST /reset-password") return send(res, 200, {});

  // ---- resumes
  if (key === "GET /resumes") return send(res, 200, { data: db.resumes });
  if (key === "POST /resumes") {
    const r = {
      id: `res_${Date.now()}`, displayName: "Uploaded resume", fileName: "my-resume.pdf", fileSize: 142_000,
      fileKey: "resumes/new.pdf", isActive: db.resumes.length === 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
    db.resumes.unshift(r as any);
    if (lab.session === "needsResume") lab.session = "needsProfile";
    return send(res, 201, { data: r });
  }
  let mm: RegExpMatchArray | null;
  if ((mm = p.match(/^\/resumes\/([^/]+)\/activate$/))) { db.resumes.forEach((r) => (r.isActive = r.id === mm![1])); return send(res, 200, {}); }
  if ((mm = p.match(/^\/resumes\/([^/]+)\/display-name$/))) {
    const r = db.resumes.find((x) => x.id === mm![1]); if (r) r.displayName = body.displayName; return send(res, 200, { data: r });
  }
  if ((mm = p.match(/^\/resumes\/([^/]+)\/download$/))) return send(res, 200, { url: "data:application/pdf;base64,JVBERi0xLjQK" });
  if ((mm = p.match(/^\/resumes\/([^/]+)$/)) && m === "DELETE") { db.resumes = db.resumes.filter((r) => r.id !== mm![1]); return send(res, 200, {}); }

  // ---- application profile
  if (key === "GET /jobapplicationprofile") return send(res, 200, { data: db.profile ?? blankProfile });
  if (p === "/jobapplicationprofile") {
    db.profile = { ...(db.profile ?? blankProfile), ...body };
    if (m === "POST") lab.session = "complete";
    return send(res, 200, {});
  }

  // ---- job search
  if (key === "POST /jobs/search") {
    await new Promise((r) => setTimeout(r, 1200));
    db.history.unshift({ searchQuery: body.searchQuery, location: body.location, dateCutoff: body.dateCutoff, requestedAt: new Date().toISOString() });
    return send(res, 200, { jobs: withinSalary(db.discovered, body.salaryMin, body.salaryMax, body.currency) });
  }
  if (key === "GET /jobs/search/history") return send(res, 200, { data: db.history });

  // ---- job applications
  if (key === "GET /jobs") {
    const rows = db.jobs.filter((j) =>
      (!q.get("status") || j.status === q.get("status")) &&
      (!q.get("response_status") || j.responseStatus === q.get("response_status")) &&
      (like(j.jobTitle, q.get("search")) || like(j.companyName, q.get("search"))));
    return send(res, 200, { data: page(rows, q) });
  }
  if (key === "POST /jobs/apply") {
    const j = {
      id: `job_${Date.now()}`, url: body.url ?? "", jobTitle: body.jobTitle || "New role",
      companyName: body.companyName || (body.url ? new URL(body.url).hostname.replace(/^www\./, "") : "Unknown company"),
      status: "queued", hasApplicationData: false, appliedUsingExtension: false, responseStatus: "none",
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
    db.jobs.unshift(j as any);
    return send(res, 201, { data: j });
  }
  if ((mm = p.match(/^\/jobs\/([^/]+)\/user-action$/))) return send(res, 200, F.userAction);
  if ((mm = p.match(/^\/jobs\/([^/]+)\/user-action\/submit$/))) {
    const j = db.jobs.find((x) => x.id === mm![1]); if (j) { j.status = "queued"; j.updatedAt = new Date().toISOString(); } return send(res, 200, {});
  }
  if ((mm = p.match(/^\/jobs\/([^/]+)\/live-view$/))) return send(res, 200, { data: { url: `/__mock/live-page/${mm[1]}` } });
  if ((mm = p.match(/^\/jobs\/([^/]+)\/application-data$/))) return send(res, 200, { data: withLiveEdits(mm[1], F.applicationData) });
  if ((mm = p.match(/^\/jobs\/([^/]+)\/(cancel|retry-application)$/))) {
    const j = db.jobs.find((x) => x.id === mm![1]); if (j) j.status = mm![2] === "cancel" ? "cancelled" : "queued"; return send(res, 200, {});
  }
  if ((mm = p.match(/^\/jobs\/([^/]+)$/))) {
    if (m === "DELETE") db.jobs = db.jobs.filter((x) => x.id !== mm![1]);
    else { const j = db.jobs.find((x) => x.id === mm![1]); if (j) Object.assign(j, body); }
    return send(res, 200, {});
  }
  if (key === "POST /workflows/signal") return send(res, 200, {});

  // ---- proposed: autopilot, matches, answer bank
  if (key === "GET /autopilot") return send(res, 200, { data: db.autopilot });
  if (key === "PATCH /autopilot") {
    db.autopilot = { ...db.autopilot, ...body, targets: { ...db.autopilot.targets, ...(body.targets ?? {}) } };
    if (db.autopilot.enabled && !db.autopilot.nextRunAt) db.autopilot.nextRunAt = new Date(Date.now() + 36e5).toISOString();
    return send(res, 200, { data: db.autopilot });
  }
  if (key === "GET /matches") return send(res, 200, { data: db.matches });
  if ((mm = p.match(/^\/matches\/([^/]+)$/)) && m === "PATCH") {
    const x = db.matches.find((r) => r.id === mm![1]); if (x) Object.assign(x, body); return send(res, 200, { data: x });
  }
  if ((mm = p.match(/^\/matches\/([^/]+)\/(approve|skip|undo)$/))) {
    const x = db.matches.find((r) => r.id === mm![1]);
    if (!x) return send(res, 404, { error: "not found" });
    x.status = mm![2] === "approve" ? "approved" : mm![2] === "skip" ? "skipped" : "new";
    if (mm![2] === "approve") {
      const now = new Date().toISOString();
      db.jobs.unshift({ id: `job_${x.id}`, url: x.url, jobTitle: x.title, companyName: x.companyName, status: "queued", hasApplicationData: false, appliedUsingExtension: false, responseStatus: "none", createdAt: now, updatedAt: now } as any);
    }
    if (mm![2] === "undo") db.jobs = db.jobs.filter((j) => j.id !== `job_${x.id}`);
    return send(res, 200, { data: x });
  }
  if (key === "POST /answers/improve") { await new Promise((r) => setTimeout(r, 600)); return send(res, 200, { data: improve(body) }); }
  if (key === "GET /answers") return send(res, 200, { data: db.answers });
  if (key === "POST /answers") {
    const a = { id: `an_${Date.now()}`, source: "you", usedCount: 0, lastUsedAt: null, ...body };
    db.answers.unshift(a); return send(res, 201, { data: a });
  }
  if ((mm = p.match(/^\/answers\/([^/]+)$/))) {
    if (m === "DELETE") db.answers = db.answers.filter((a) => a.id !== mm![1]);
    else { const a = db.answers.find((x) => x.id === mm![1]); if (a) Object.assign(a, body, { source: "you" }); }
    return send(res, 200, {});
  }

  // ---- suggested: connections (calendar; email lives under /inbox)
  if (key === "GET /connections") return send(res, 200, { data: { calendar: db.calendar } });
  if (key === "POST /connections/calendar") {
    await new Promise((r) => setTimeout(r, 900));
    db.calendar = { provider: body.provider ?? "google", email: body.provider === "outlook" ? "ada.okafor@outlook.com" : "ada.okafor@gmail.com", connectedAt: new Date().toISOString(), addInterviews: true };
    return send(res, 200, { data: { calendar: db.calendar } });
  }
  if (key === "PATCH /connections/calendar") { if (db.calendar) Object.assign(db.calendar, body); return send(res, 200, { data: { calendar: db.calendar } }); }
  if (key === "DELETE /connections/calendar") { db.calendar = null; return send(res, 200, { data: { calendar: null } }); }

  // ---- suggested: inbox sync
  if (key === "GET /inbox") return send(res, 200, { data: db.inbox });
  if (key === "POST /inbox/connect") {
    await new Promise((r) => setTimeout(r, 900));
    db.inbox.connection = { provider: body.provider ?? "gmail", email: body.provider === "outlook" ? "ada.okafor@outlook.com" : "ada.okafor@gmail.com", connectedAt: new Date().toISOString(), lastSyncAt: new Date().toISOString(), scanned: 0, matched: 0 };
    return send(res, 200, { data: db.inbox });
  }
  if (key === "POST /inbox/disconnect") { db.inbox = { connection: null, messages: [] }; return send(res, 200, { data: db.inbox }); }
  if (key === "POST /inbox/sync") {
    await new Promise((r) => setTimeout(r, 800));
    if (db.inbox.connection) db.inbox.connection.lastSyncAt = new Date().toISOString();
    return send(res, 200, { data: db.inbox });
  }
  if ((mm = p.match(/^\/inbox\/([^/]+)$/))) {
    if (m === "DELETE") { db.inbox.messages = db.inbox.messages.filter((x) => x.id !== mm![1]); return send(res, 200, {}); }
    const msg = db.inbox.messages.find((x) => x.id === mm![1]);
    if (msg) Object.assign(msg, body);
    return send(res, 200, { data: msg });
  }

  // ---- suggested: interviews
  if (key === "GET /interviews") return send(res, 200, { data: db.interviews });
  if (key === "POST /interviews") { const iv = { id: `iv_${Date.now()}`, source: "manual", status: "scheduled", outcome: null, notes: "", interviewers: [], ...body }; db.interviews.push(iv); return send(res, 201, { data: iv }); }
  if ((mm = p.match(/^\/interviews\/([^/]+)\/prep$/))) { const iv = db.interviews.find((x) => x.id === mm![1]); return send(res, 200, { data: F.prepFor(iv?.companyName ?? "") }); }
  if ((mm = p.match(/^\/interviews\/([^/]+)$/))) {
    if (m === "DELETE") { db.interviews = db.interviews.filter((x) => x.id !== mm![1]); return send(res, 200, {}); }
    const iv = db.interviews.find((x) => x.id === mm![1]); if (iv) Object.assign(iv, body);
    return send(res, 200, { data: iv });
  }

  // ---- suggested: plan and billing (no real payments; the lab just flips the plan)
  if (key === "GET /billing") return send(res, 200, { data: db.billing });
  if (key === "POST /billing/change") {
    const limits: Record<string, number> = { free: 10, pro: 300, max: 1000 };
    const price: Record<string, number> = { pro: 19, max: 49 };
    const b = db.billing;
    b.plan = body.plan; b.interval = body.interval ?? b.interval; b.cancelAtPeriodEnd = false;
    b.usage.limit = limits[b.plan] ?? 10;
    if (b.plan !== "free") {
      b.card = b.card ?? { brand: "Visa", last4: "4242", exp: "08/28" };
      b.renewsAt = b.renewsAt ?? new Date(Date.now() + 30 * 864e5).toISOString();
      b.invoices.unshift({ id: `in_${Date.now()}`, date: new Date().toISOString(), amount: b.interval === "year" ? price[b.plan] * 10 : price[b.plan], currency: "USD", status: "paid", description: `${b.plan === "pro" ? "Pro" : "Max"} · ${b.interval === "year" ? "yearly" : "monthly"}` });
    } else { b.renewsAt = null; }
    return send(res, 200, { data: b });
  }
  if (key === "POST /billing/cancel") { db.billing.cancelAtPeriodEnd = true; return send(res, 200, { data: db.billing }); }
  if (key === "POST /billing/resume") { db.billing.cancelAtPeriodEnd = false; return send(res, 200, { data: db.billing }); }

  // ---- cover letters
  if (key === "GET /coverletter") {
    const rows = db.letters.filter((c) => like(c.companyName, q.get("search")) || like(c.jobTitle, q.get("search")));
    return send(res, 200, { data: page(rows.map(({ coverLetter, ...rest }) => rest), q) });
  }
  if (key === "POST /coverletter" || key === "POST /coverletter/regenerate") {
    const c = { id: body.id ?? `cl_${Date.now()}`, status: "processing" };
    if (!body.id) db.letters.unshift({ ...body, id: c.id, status: "processing", coverLetter: "", coverLetterPreview: "", createdAt: new Date().toISOString() });
    return send(res, 200, c);
  }
  if ((mm = p.match(/^\/coverletter\/([^/]+)$/)) && m === "DELETE") { db.letters = db.letters.filter((c) => c.id !== mm![1]); return send(res, 200, {}); }
  if ((mm = p.match(/^\/coverletter\/([^/]+)$/))) return send(res, 200, db.letters.find((c) => c.id === mm![1]) ?? F.coverLetters[0]);

  // ---- feedback / issues
  if (key === "GET /issues") {
    let rows = db.issues.filter((i) => like(i.title, q.get("search")) && (!q.get("type") || i.type === q.get("type")));
    if (q.get("resolved")) rows = rows.filter((i) => String(i.isResolved) === q.get("resolved"));
    if (q.get("sort") === "upvotes_asc") rows = [...rows].sort((a, b) => a.upvoteCount - b.upvoteCount);
    if (q.get("sort") === "upvotes_desc") rows = [...rows].sort((a, b) => b.upvoteCount - a.upvoteCount);
    return send(res, 200, { data: page(rows, q) });
  }
  if (key === "POST /issue") return send(res, 201, {});
  if ((mm = p.match(/^\/issue\/([^/]+)\/comments$/))) {
    if (m === "POST") { db.comments.push({ ...F.issueComments[2], id: `cm_${Date.now()}`, commentJson: body.commentJson, commentText: body.commentText, createdAt: new Date().toISOString() }); return send(res, 201, {}); }
    return send(res, 200, { data: page(db.comments, q) });
  }
  if (/^\/issue\/[^/]+\/(upvote|resolve|comments\/[^/]+\/upvote)$/.test(p)) return send(res, 200, {});
  if ((mm = p.match(/^\/issue\/([^/]+)$/))) return send(res, 200, F.issueDetail(mm[1]));

  // ---- admin cost tracking
  if (key === "GET /cost") {
    const pg = page(db.costs, q);
    return send(res, 200, { ...pg, total_accumulated_cost: db.costs.reduce((s, c) => s + c.total_cost, 0) });
  }
  if (key === "GET /cost/search") return send(res, 200, { users: db.costs.length ? [F.costRecords[0].user] : [], job_applications: [] });

  send(res, 404, { error: `lab mock has no handler for ${key}` });
}

function fresh(who: typeof lab.who) { lab.who = who; db = seed("empty"); lab.data = "empty"; resetLive(); }
function setLab(patch: Partial<typeof lab>) {
  if (patch.data && patch.data !== lab.data) {
    db = seed(patch.data); resetLive();
    for (const r of hanging) r.destroy();
    hanging.clear();
  }
  Object.assign(lab, patch);
}

export function irisLab(_opts: { marketingUrl: string }) {
  return {
    name: "iris-mock-api",
    configureServer(server: any) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const url = new URL(req.url ?? "/", "http://mock");
        if (url.pathname.startsWith("/__mock")) return handleApi(req, res, url).catch((e) => send(res, 500, { error: String(e) }));
        next();
      });
    },
  };
}
