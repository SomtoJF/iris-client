# Suggested build × Figma Section 2: process, decisions, roadmap

Source: Figma "Vibe-coded Designs", Section 2 (node 1346:13015). Seven 1800×1127 frames: Overview, Matches,
Applications (list, board, cover letters), Inbox and Schedule.
Code: `src/v2/`. This folder ships only the **Suggested** build (the paid product direction); the earlier Primary build, a straight restyle of today's app, was left out.

---

## 1. Process

| Step | What I did | Why |
|---|---|---|
| 1. Read the frames | Screenshotted all 7 frames and dumped every layer's auto-layout (padding, gap, radius, fill, stroke, text style) with the Plugin API. | Screenshots alone hide the spacing, and building by eye drifts by a few pixels on every element. |
| 2. Read the system | Pulled all variable collections, the local text styles, and a count of every style, fill and variable the section actually uses. | This showed which tokens are real, which are stray hex values, and where two libraries overlap. |
| 3. Map to code | Put the Primitives (Grey 25–900, Purple, Dark Blue → `blue`, Light Blue → `sky`, Green, Red, Orange, Yellow) and the role tokens (`strong`, `sub`, `soft`, `faint`, `surface`, `layer`) into `@theme` in `index.css`. Each text style became a `ts-*` utility. | Classes like `text-grey-500` and `ts-sm` read like the Figma names, so you can check the code against the file line by line. |
| 4. Separate the builds | New shell and pages live in `src/v2/`. `App.tsx` swaps them in with `ByBuild` for the Suggested build only. The `.v2` wrapper re-points the old accent tokens to Purple. | The Primary build stays a faithful redesign of today's product. Suggested pages that aren't redesigned yet (Autopilot, Answer bank, Find jobs, Analytics, Settings, Feedback) still match the new accent. |
| 5. Build | Shared primitives in `v2/ui.tsx` (buttons, tabs, table head, status pills, reply squares, chips, side panel, detail rows), then one file per screen. Everything runs on the existing mock API. | Each Figma component is built once and reused. Nothing in these screens is hard-coded sample data. |
| 6. Verify | Clicked through every screen at 1800×1127 (the frame size) and at 1280, in both Filled and Empty data. | The goal was to match the frames and also hold up with real data and edge cases. |

---

## 2. Where Figma didn't line up, and what I chose

### Typography
| In the file | Problem | Decision |
|---|---|---|
| Page titles use **Open Runde Semibold 24/32**, but `Inter/Header/H5` is set to **SF Pro** | Three families for one role. SF Pro can't be licensed for the web. | Titles use `--font-title: "Open Runde", Inter`. Open Runde is a rounded Inter, so the metrics match, and it renders if the font is installed. Stat numbers use Inter 500 24/32 (`ts-h5`). |
| **Geist** in `xs-bold`, `sm-link`, `sm-bold` and `xs` (week labels, "Tools", "Details", company names, emails) | A second body family mixed into Inter text | Everything maps to the Inter style of the same size and weight. One body family. |
| `Inter/Body/sm/sm` exists twice: local at −2% tracking, a remote library copy at −3% | Same name, different value | The local style (−2%) wins, since it's the one defined in this file. |
| Aspekta (`Nextlynx-text/Body/lg`) is applied to 34 layers | Leftover style from another project's library | Dropped. Those layers render Inter. |
| "PRO" badge is SF Pro Expanded Bold 10 | Off-system font | Inter 10/14, bold, uppercase. |

### Colour
| In the file | Decision |
|---|---|
| Stray hexes: `#909090` (company and email text), `#505050` (menu text), `#9c9e9c` (version line), `#f0f0f0` (menu dividers), `#fdfdfd` (white buttons), `#e7e8e9` (editor rule) | Snapped to the nearest primitive: Grey/400, Grey/700, Grey/400, Grey/50, white, Grey/100. |
| `Neutral/100 #ebebeb` and `Neutral/400 #a4a4a4` from another library (stat card border, popover, sub labels) | Grey/100 and Grey/400. One grey ramp. |
| "Assessment" pill is `#cc2d84` on `#ffebf6`, with no variable | Kept the colour and added it as `pink-50/600` tokens, so it's in the system. |
| Accent: the variables call it Purple/400, and an extra "Accent/500 #9e67f7" exists | Purple/400 `#865cff` is the accent everywhere (bars, links, checkboxes, focus). Accent/500 isn't used. |

### Components and behaviour
| In the file | Problem | Decision |
|---|---|---|
| Autopilot and Find Jobs share the `search-ai` icon. `refresh-4-ai` and `ai-fill` aren't in `@mingcute/react` 3.1. | Duplicate icon, and three icons missing | Autopilot = `aiming`, Find jobs = `search-2`, Matches = `refresh-4`, Improve with AI = `sparkles`. Active nav items use MingCute's filled variant. |
| The Autopilot strip uses `location-line` | A map pin doesn't say "autopilot" | Uses the same `aiming` icon as the nav item. |
| The "Teams" section (Sales, Engineering, Design…) appears in 6 of 7 frames | Carried over from the CRM reference; Iris has no teams | Removed. The Overview frame doesn't have it either. |
| The account popover is drawn open, with **Dark mode** and **Subscribe to PRO** while the badge already says PRO | It's a state, not layout. Dark mode doesn't exist yet. The subscribe link contradicts the badge. | It opens from the account button. "Subscribe to PRO" shows only on Free; paid plans see "Plan and billing". Dark mode is left out until it exists (see roadmap). The Build/Data review switches moved into this menu, so the sidebar matches Figma exactly. |
| Applications table's last column is headed **"Salary"** but shows "2 hours ago" | Wrong header | Renamed to **Added**. |
| The first day group has no label; "Yesterday" does | Inconsistent | Every group gets a label: Today, Yesterday, This week, Earlier. |
| "1-5 of 5" under lists of 11 rows | Placeholder | Real counts. |
| Matches panel's **Status** row shows "Open website" | The label didn't fit the value | Label is **Posting**. Added a Salary row when the match has one. |
| Matches panel's **Cancel** button | Ambiguous on a match | **Skip**, the same action as the row's ✕. Applied and skipped matches show **Undo**. |
| Matches' coloured square after the company | Its meaning wasn't defined | It's the worst caveat: red = a deal-breaker, yellow = worth a look, none = all good. Hover shows the reason. |
| Confidence bars are green, grey and yellow, but every one says 89% | Placeholder | ≥85 green, 70–84 grey, <70 yellow. |
| Inbox pill layers are named "Applied" but say "Accepted", and "Paused" but say "Pending"/"Assessment" | A "Thanks for applying" email was labelled "Accepted" | Mail kinds map to: received → Pending, needs reply → Needs attention, interview → Scheduled, assessment → Assessment (`document-2` icon, so it doesn't share Pending's pause icon), offer → Offer, rejection → Rejected. |
| Every inbox row has the yellow square; only some rows are bold | Two signals that disagree | Bold plus the square means unread. Opening a mail marks it read. |
| Inbox and Schedule headers use 20px padding plus a rule; other pages use 32/40 with no rule | Two page frames | One page frame everywhere (32/40, no rule). Inbox and Schedule keep **Refresh** as their action. |
| The mail panel opens with a Feedback/Close toolbar and its own sender header; every other panel uses one header (logo, name, close) | The one panel that read differently | The mail panel now uses the shared `PanelHead`: sender and email, then the label and received-date chips. **Feedback** moved to the bottom actions next to Reply, with Delete on the right, like Apply/Skip in Matches. It's something you do after reading, so it goes at the end. Its menu opens upward. |
| Empty states weren't drawn in Section 2 | Each screen would have invented its own | One `EmptyState` (`src/v2/ui.tsx`) in the file's language: a grey-25 surface (r16, the panel body-card fill), a 96px illustration from the Figma mail set (`Component 1`, node 1339:12191, exported as paths in `src/v2/art.tsx` with fills mapped to purple-400 / purple-100 / white), the title in `ts-md-bold`, one line of why in `ts-sm` grey-500, and the next step as an outline button. Each meaning gets one illustration: **favorite** = nothing to review, **send** = nothing sent yet, **deliver** = no cover letters, **open** = connect your inbox, **user** = no interviews, **pending** = nothing matches a search, filter or tab (always with a Clear or See all button). The old Inbox connect card was replaced by the same pattern. On Schedule, an empty calendar grid is no longer shown when there are no interviews at all. |
| Inbox has a list/board switch | There's no board view for mail | Removed on Inbox. On Schedule the switch toggles **Calendar / List**. |
| Schedule reuses the Inbox tabs (Applications, Needs you…) and the email panel | Placeholders copied from Inbox | Tabs are **All / Upcoming / Past**. The panel follows the job-panel pattern: interview details, outcome, prep (about the role, what you told them, likely questions), Add to calendar (.ics) and Delete. |
| The calendar has no month name and shows "17" twice | Missing control, and a typo | Added ‹ Month Year › next to the view switch. Dates are computed. |
| The board's ⋯ and + per column | No defined action | Left out rather than shipped as dead buttons. Cards drag between columns to change the reply. Added a **Rejected** column so rejected applications don't disappear. |
| Panel chips "Design · New York, USA · Full-time" on applications | iris-api has no location or job type for applications | Applications show category plus the posting's site. Matches show category, location and arrangement, which the API does have. |
| Cover letter: **Improve with AI**, Shorten, More formal, Custom | No endpoint | Shown at reduced opacity with "Soon". Bold, italic, underline, align, link and undo/redo work in the editor. Copy and Delete work. |
| Delete on mail and cover letters | The mock had no delete routes | Added `DELETE /inbox/:id` and `DELETE /coverletter/:id` to `mock/mock-api.ts` and `api.ts`. |
| Panel is part of an 1800px canvas | A 440px fixed panel squeezes tables on laptops | Inline from 1536px up; below that it slides over the content. |

---

## 3. Roadmap

**Phase 1: done (this pass)**
- Figma tokens and text styles in code; the `.v2` scope
- Shell, sidebar, account menu, Apply menu
- Overview, Matches, Applications (list, board, cover letters), Inbox, Schedule, with filled and empty states

**Phase 2: done (second pass)**
- **Buttons:** one shape everywhere (r10, 16px icon, ts-sm), two heights only: 38px on the page (title-row action, toolbars, empty states, matching the 38px search/view buttons) and 32px inside rows, panels and strips. `dark` is the one primary action, `outline` every secondary (the old shadowed "raised" style now renders as outline). In panels, Reply / Feedback / Add to calendar / Skip / Undo are all outline, Delete is danger.
- **Apply** is a single button with no dropdown. It opens the paste-a-link sheet. Find jobs and Matches already have their own nav items, so the menu repeated the sidebar.
- **Menus** use one v2 style (`Menu`, `MenuItem`, `MenuLabel`, `MenuRule` in `ui.tsx`). Reply options show the same coloured square as the table. Status and mail-kind icons take their pill's colour (`TONE_TEXT`). The "Did they reply?" heading is gone. The squares were invisible before because an empty inline span has no size; `Square` is now `inline-block`.
- **Empty-state illustrations** are 60px.
- **Overview:** the company logos fan out as in Figma (24px, r8, -16 overlap, 2px white ring, tilted 7° / 0° / -8°). The range select uses the same outline style and the Down chevron as Filter. Two blocks were added under the Autopilot strip, so the page answers "what now?": **Needs you** (up to 3 blocked applications) and **Coming up** (the next 3 interviews). Each row opens that item's panel.
- **Autopilot:** the purple strip carries the status and the Pause / Turn on button. Approval modes are two selectable cards. Every setting is a row (label and hint on the left, control on the right). Targets are tag inputs and toggle chips. The dark "Unsaved changes" bar is shared (`SaveBar`).
- **Answer bank:** unanswered questions first in an orange block (the "Needs attention" colour), then topic tabs, search and a table. Clicking an answer, or "Add answer", opens the right panel, the same one Matches, Applications, Inbox and Schedule use.
- **Find jobs:** one 38px search row (role, location, posted, Search), recent searches as chips, and results in the shared table with checkboxes, logos and a row Apply.
- **Analytics:** the Overview stat card; bars that reuse the reply squares and status colours; a By role table.
- **Settings:** title and tabs (Profile, Resumes, Plan and billing, Account) and settings sections. Resumes is a table with a row menu (Rename, Make default, Delete). Billing has purple-bordered Pro, a usage bar, and invoices as rows.
- **Feedback:** Open / Resolved / All tabs, search and type tabs, a table with a vote button. A post or a new post opens in the right panel. `/feedback/:id` and `/feedback/new` redirect to `/feedback?id=…` in Suggested.
- Shared form pieces live in `src/v2/form.tsx`: Input (optional icon), Textarea, Select, TagInput, Toggles, Switch, Range, Section, Row, SaveBar.

- **Links** (Figma node 1326:7242): every external link is a `LinkPill`. It has a Light Blue/50 fill, a 0.6px Light Blue/100 border, r6 and 2/2/2/6 padding. The text is Light Blue/600 with a dotted Light Blue/400 underline, followed by a 16px arrow. By default it shows the site's domain (e.g. `raycast.com`), not "Open website". It's used for the Matches posting, the Applications panel and board, the Schedule meeting link, and a new Posting column in Find jobs. `sky-100` (#cce8ff) was added for the border. Company names under job titles are plain text now, so there's only one link style.
- **Collapsed sidebar** (Figma Sidebar, Property 1=Collapsed): the collapse button now turns the sidebar into a 59px rail instead of hiding it. The rail has the logo, then 32×32 icon rows (Grey/50 when active), with a 1px Grey/100 rule in place of the "Tools" heading. The footer icons are Grey/300 and the avatar sits in a 34px tile; the account menu still opens from it. Figma doesn't show how to expand the rail again, so hovering the logo swaps it for the sidebar icon and clicking it expands. Each icon has its label as a tooltip. The choice is remembered (`localStorage iris-v2-rail`). The "Teams" group in the component isn't in the product, so it's left out.

**Still on the old components (next iteration)**
1. Profile fields in Settings: they come from `components/profile-form`, which onboarding shares, so they're wrapped in v2 sections but the inputs are still the old ones (they do pick up the purple accent).
2. The Apply-by-link sheet and the "Answer" sheet for blocked applications still use the old Sheet, not the right panel.
3. Admin usage isn't part of this build yet.

**Phase 3: things the design implies that need product or API work**
1. **Dark mode.** The popover asks for it. The `Tokens` collection already separates roles from primitives, so it's a second mode for `strong / sub / soft / surface / layer`.
2. **AI rewrite for cover letters** (`POST /coverletter/:id/rewrite { style }`), then turn the "Improve with AI" pills on.
3. **Location and job type on applications** (store them from the posting) so the Figma chips can show on applications too.
4. **Server paging and filters** for Applications and Inbox. The v2 list loads up to 500 rows and filters on the client.
5. **Bulk actions** on Matches and Applications through the API (one call, not N).
6. **Inbox "Feedback"**: the "This label is wrong" correction should teach the classifier, not just revert.

**Phase 4: polish**
- Keyboard: J/K to move through rows, Enter opens the panel, Esc closes it, A/S to apply or skip a match
- Hover previews on calendar logos; drag interviews to reschedule
- Collapsed sidebar state (the Figma component has an "Expanded" property, so a collapsed variant probably exists)
- Mobile: a 393-wide pass like the NextLynx mobile rules

---

## 4. Files

- `src/index.css`: Figma primitives, role tokens, `ts-*` text styles, `.v2` scope
- `src/v2/icons.ts`: MingCute icons by their Figma names
- `src/v2/ui.tsx`: shared primitives and status maps (`APP_STATUS`, `REPLY`, `MAIL`)
- `src/v2/art.tsx` (Figma mail illustrations)
- `src/v2/Shell.tsx`, `Overview.tsx`, `Matches.tsx`, `Applications.tsx`, `Inbox.tsx`, `Schedule.tsx`
- `src/v2/Autopilot.tsx`, `Answers.tsx`, `JobSearch.tsx`, `Analytics.tsx`, `Settings.tsx`, `Feedback.tsx`
- `src/v2/form.tsx`: shared form pieces
- `src/App.tsx`: `ByBuild` routing, `/schedule`, and `/interviews` → `/schedule` in Suggested
- `src/lib/api.ts`, `mock/mock-api.ts`: delete routes for mail and cover letters
