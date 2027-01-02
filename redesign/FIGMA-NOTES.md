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
- **Menus and dropdowns** share one floating layer (`popup.tsx`), drawn on `<body>` so tables and panels never clip it: white, Grey/100 border, r16, 4px padding, 32px rows at r10 with 8px sides and gaps. It flips up when there is no room and follows its button. Rows are an icon, a label and a tick, with no headings, notes or subtext. Icons take the text's colour (Delete is red, icon included); only status icons and reply squares keep their own, because they match the pill in the table. There are no native selects: use `Select` (`select.tsx`), which adds a search row past ten options, and `DateInput` for dates.
- **Empty-state illustrations** are 60px.
- **Overview:** the company logos fan out as in Figma (24px, r8, -16 overlap, 2px white ring, tilted 7° / 0° / -8°). The range select uses the same outline style and the Down chevron as Filter. Two blocks were added under the Autopilot strip, so the page answers "what now?": **Needs you** (up to 3 blocked applications) and **Coming up** (the next 3 interviews). Each row opens that item's panel.
- **Autopilot** (Figma node 1376:17133, rebuilt 2026-12-10). The page is now:
  - **Status:** the Avatar Studio Nerd (purple, square glasses, blush, gloss), drawn by the studio's own engine (`src/v2/avatar-engine.ts`, copied from `moniwise-avatar-studio/avatar.js`; edit it there and copy it over). While Autopilot runs it writes on its clipboard (Working); paused, it puts the clipboard away and falls asleep (Asleep), using the studio's "bring" transition. Next to it is the sentence "Autopilot is on. 6 of 15 applications today. Next search in [alarm icon] 1 minute / last ran 6 hours ago" in 20px Open Runde, with the times dark and dotted-underlined, and Pause (or Turn on) on the right. Under reduced motion the avatar holds still.
  - **Tabs:** Preferences, Exceptions, and Decision & Limits (kept in `?tab=`). Decision & Limits is the one Figma draws. You chose to move the other settings into the two other tabs: Preferences has what to look for and the resume; Exceptions has companies and words to skip. The counts are the number of job titles and the number of exclusions. A new setup opens on Preferences.
  - **Decision & Limits:** two r24 approval cards with the solar file-check icon (Purple/50 fill when chosen, a check-circle; a Grey/100 border and an empty ring when not). Picking the Max card on Pro opens the upgrade prompt. The daily limit is a Grey/50 track of ten stops (3, 5, 8, 10, 12, 15, 20, 25, 30, 40): a white fill with a grip runs to the chosen stop, later stops are dots, and you can click, drag or use the arrow keys. The value shows on the right as "15 applications/day".
  - Pausing or resuming keeps unsaved edits; one save bar covers all three tabs. On phones the sentence drops below the avatar.
  - **Follow-up changes (your notes, 2026-12-10):** the two approval cards sit side by side and stack on phones. Job titles and Locations are chip fields with a suggestion list (`src/v2/pickers.tsx`, lists in `src/v2/places.tsx`). The list forgives typos. Locations can be Remote (globe icon), a whole country or a city, each with its country's flag (`country-flag-icons`). Currency and amount share one field split by a full-height rule, and the currency shows its flag and country. The resume picker has a PDF icon and shows the file name and size underneath.
- **Applications follow-ups:** a Location column shows "United Kingdom +2" or "Remote +1", and the side panel lists every location. Answers shows every field on the form. Activity is a feed grouped by week, with coloured icons on a line and foldable quoted cards. Links are plain blue underlined text with the arrow, with no fill or border. `locations` on an application is a proposed field that iris-api doesn't have yet.
- **Answer bank:** unanswered questions first in an orange block (the "Needs attention" colour), then topic tabs, search and a table. Clicking an answer, or "Add answer", opens the right panel, the same one Matches, Applications, Inbox and Schedule use.
- **Find jobs:** one 38px search row (role, location, posted, Search), recent searches as chips, and results in the shared table with checkboxes, logos and a row Apply.
- **Analytics:** the Overview stat card; bars that reuse the reply squares and status colours; a By role table.
- **Settings:** title and tabs (Profile, Resumes, Plan and billing, Account) and settings sections. Resumes is a table with a row menu (Rename, Make default, Delete). Billing has purple-bordered Pro, a usage bar, and invoices as rows.
- **Feedback:** Open / Resolved / All tabs, search and type tabs, a table with a vote button. A post or a new post opens in the right panel. `/feedback/:id` and `/feedback/new` redirect to `/feedback?id=…` in Suggested.
- Shared form pieces live in `src/v2/form.tsx`: Input (optional icon), Textarea, Select, TagInput, Toggles, Switch, Range, Section, Row, SaveBar.

- **Links** (Figma node 1326:7242): every external link is a `LinkPill`. It has a Light Blue/50 fill, a 0.6px Light Blue/100 border, r6 and 2/2/2/6 padding. The text is Light Blue/600 with a dotted Light Blue/400 underline, followed by a 16px arrow. By default it shows the site's domain (e.g. `raycast.com`), not "Open website". It's used for the Matches posting, the Applications panel and board, the Schedule meeting link, and a new Posting column in Find jobs. `sky-100` (#cce8ff) was added for the border. Company names under job titles are plain text now, so there's only one link style.
- **Collapsed sidebar** (Figma Sidebar, Property 1=Collapsed): the collapse button now turns the sidebar into a 59px rail instead of hiding it. The rail has the logo, then 32×32 icon rows (Grey/50 when active), with a 1px Grey/100 rule in place of the "Tools" heading. The footer icons are Grey/300 and the avatar sits in a 34px tile; the account menu still opens from it. Figma doesn't show how to expand the rail again, so hovering the logo swaps it for the sidebar icon and clicking it expands. Each icon has its label as a tooltip. The choice is remembered (`localStorage iris-v2-rail`). The "Teams" group in the component isn't in the product, so it's left out.

- **Landing page** (`src/v2/Landing.tsx`, `/` and `/pricing` in Suggested). Figma has no landing frame. The page uses the app's tokens, text styles and components, and takes its structure from hoplite.sh, which you pointed to:
  - A purple announcement bar.
  - A sticky nav that gains a white background once you scroll.
  - A left-aligned hero over soft purple light.
  - A framed product shot: the app's own Matches page and sidebar (`src/v2/screens.tsx`), fed the demo account's data and scaled down from 1440 × 900. While it's on screen a cursor applies to the best match, the row leaves To review and the Applied count goes up.
  - An inputs → work → results diagram on Grey/25: the resume, rules and answer bank feed an "Applying" card with status pills, which leads to a receipt and sorted replies.
  - "Built for real-world applying", after sendr.ai: a heading row, then four cards. The real Matches page, drifting rows of company logos, the Autopilot steps lighting up in turn, and an interview card built from the Schedule panel's pieces.
  - "Watch it work", after weav.com: an accordion of Inbox, Schedule and Answer bank on the left, and the real page on the right being used. Replies arrive and get labelled, a Wise interview lands in the calendar, and an answer gets typed and saved. It moves on to the next item every ten seconds and pauses while you hover the list.
  - One dark trust panel.
  - The plan cards from Settings.
  - FAQ, a closing call with real company logos on an arc (after peec.ai; the lit one shows its name), and a footer that ends on a large Grey/50 "iris" wordmark.

  Two changes from the reference:
  - The display headings use Open Runde at 36–56px. The app's largest style is 24px (`ts-title`), so these are the one size step added for marketing.
  - The sample companies are real ones from the demo account (Raycast, Wise, Stripe, Paystack and others), with logos from `public/logos`.

- **Sign up, log in and onboarding** (`src/v2/Auth.tsx`, `src/v2/Onboarding.tsx`, `src/v2/profile-fields.tsx`). Figma has none of these, so they use the landing page's language:
  - Auth is a split screen: the form on white on the left; on wide screens, a Grey/25 panel on the right with the purple light, a headline, and two product cards (this morning's matches and a reply). On phones only the form shows.
  - Fields use the new `Field` (label, Optional tag, hint or a red error that clears as you type) and the 38px inputs. Password has show/hide, and sign-up turns the "8 to 20 characters" hint green once it fits.
  - Sign-up now logs you straight in and starts onboarding. Before, it sent you back to the log-in page to type the same details again.
  - Onboarding: one frame for all three steps. Wordmark and Log out on top, a named track (Resume · Profile · Your search) in Purple/400, a left-aligned 28px title, and one sticky action bar at the bottom.
  - Profile is four sections, one at a time inside a bordered card, with a section stepper. The ids, fields and validation are the shared ones from `components/profile-form`; only the inputs are new. Yes/no questions became a `Segment` control instead of radio buttons.
  - The search step shows a live Autopilot sentence ("Every morning Iris will look for…") so you can see what your answers mean.
  - `/setup/search` moved outside the route guards. Saving the profile finishes onboarding, which made the onboarding guard send you to Overview before you ever saw the search step. The step now checks sign-in itself.

- **Charts** (`src/v2/charts.tsx`, used by Analytics). Two shapes:
  - `PairBars`: horizontal bars, a strong bar with its light tint under it (for example sent over replies), on dashed Grey/100 gridlines.
  - `LineChart`: smooth lines, the first one with a soft fill.

  Both use the same dark tooltip (`Tip`): Grey/900, r10, a swatch per row, the value in white and its meaning in Grey/400. It glides between points and the numbers morph (torph). Hovering a bar dims the other rows and rings the end of the hovered bar. The line chart snaps a dashed guide to the nearest week, and arrow keys move it.

  Analytics now has a range switch (4 weeks / 12 weeks / 6 months) that drives everything, with stat numbers that morph when it changes. Ticks are whole numbers, because these are counts.
- **Motion and torph.** `torph` (TextMorph) morphs short labels in place: button states ("Connect" → "Connecting", "Continue" → "Save and continue"), tab counts, tooltip values and stat numbers. It keeps text on one line, so it's never used on wrapping text; headlines and descriptions crossfade instead. Tabs and Segment now slide their selection pill instead of jumping.
- **Landing demos.** These only play while on screen, stop under reduced motion, and the product shot hands over to you on the first click.
  - Product shot: a cursor approves matches one by one, rows leave, the tab counts morph, and new replies land.
  - "How it works": the Applying card works through its queue, the progress and count follow, replies arrive one at a time, and the dashed connectors drift.
  - Feature cards: Apply presses row by row; replies go from "Reading" to their label.
- **Auth and onboarding motion.**
  - The sign-in panel's matches keep applying and replies rotate.
  - Log in ⇄ sign up crossfades while the panel stays put.
  - Onboarding: the current step's bar fills on arrival, and fields arrive one after another (`.rise-in`).
- **Settings → Connections** (`/settings/connections`, Suggested only):
  - Email: Gmail or Outlook, using the existing Inbox connect API, Pro-gated like Inbox. Shows "Check now" and a count of emails checked.
  - Calendar: Google or Outlook, plus a switch to add interviews automatically. This is a proposed API, mock only: `GET /connections`, `POST/PATCH/DELETE /connections/calendar`.
  - Browser: the Chrome extension link.

  Connecting morphs the button, adds a green check badge to the icon, and slides the details open. Disconnect asks once, inline ("Click to confirm" for 3 seconds), instead of a dialog.

- **Weekly line on Liveline** (`WeekLine` in `charts.tsx`). Liveline draws monotone curves: they bend between weeks but never overshoot.
  - It's a live chart, so week i is placed at now − (n−1−i) weeks and the range switch only changes `window`. Switching ranges zooms instead of redrawing.
  - Liveline's own text readout is pushed off-canvas (`tooltipY`) and its series chips are hidden. Hovering shows the same black `Tip`, anchored on the week's own point.
  - Its axis labels use Liveline's monospace font; there's no prop to change that.
- **Overview bars hover like the other charts** (`Columns` in `charts.tsx`): the hovered bar darkens, the rest dim, and the same black `Tip` glides between bars.
- **Week labels are ranges**: chart cards say "Nov 2 – Nov 8" (`weekRange`), not "Week of …".
- **Brand logos, not icons** (`public/logos/*.svg`, colour marks from the Iconify `logos` set: Google Meet, Zoom, Microsoft Teams, Google Calendar, Chrome).
  - Online interviews read the app from the meeting link (`meetingApp` / `interviewFormat` in `ui.tsx`) and show its name and logo instead of "Video". Other links show "Online meeting".
  - Connections uses the Google Calendar and Chrome logos.
- **Sidebar collapse animates.**
  - The width eases 260 ⇄ 59 on the drawer curve `cubic-bezier(0.32, 0.72, 0, 1)` over 280ms. The full sidebar keeps 260px inside, so labels are clipped, not squeezed.
  - The leaving layout fades out in 100ms; the arriving one fades in with a 2px blur. Clipping is only on while it moves, so the account menu can still open over the page from the rail.
  - Instant under reduced motion.

**Still on the old components (next iteration)**
1. The Apply-by-link sheet and the "Answer" sheet for blocked applications still use the old Sheet, not the right panel.
2. Admin usage isn't part of this build yet.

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
- Mobile: a 393-wide pass like the NextLynx mobile rules

### Not in the Figma: fixes from the design-video audit

Taken from three talks (Linear's craft, hardware feel, "vibe-coded" UI) and the apple-design / emil-design-eng skills.
- **Tooltips** (`tooltip.tsx`): one layer for the app. Any element with `data-tip` (and `data-tip-kbd` for a shortcut)
  gets it. The first waits 0.5s; the next one shows at once with no animation. Replaces every native `title`.
- **Menus**: `useMenuKeys` in `src/ui/index.tsx`. Opening focuses the first (or checked) item; arrows, Home/End,
  Escape (focus back to the button), Tab closes. Used by `Menu` and the account menu.
- **Pickers**: a ticked row stays where it is while the list is open, so a slip is one click to undo; the order
  refreshes next time it opens. Onboarding's search step and Find jobs (`SuggestInput`) use the same pickers.
- **Account menu**: your progress ("6 of 15 applications today", or the free allowance) replaces your own email,
  and an Autopilot switch pauses it from anywhere.
- **Links between things** (`related.tsx`): application, emails and interviews share `jobId`. Each side panel has
  a Related list; the interview's "Found in" links to the email that booked it. Hovering a company name anywhere
  (mouse only) opens a card with your applications, next interview and latest email there.
- **Preload**: hovering a sidebar link fetches that page's data (cached 30s), so it opens on content.
- **Matches**: location shows the globe / flag like everywhere else.
- **Corners**: Figma 60% corner smoothing on every rounded box (not pills or circles) where `corner-shape` is supported: each radius is scaled 1.6x with `superellipse(1.78)`, which keeps the corner tip where a round corner puts it and lengthens the curve the way Figma does. Rules and the list of radii are in `src/index.css`; logos, the tooltip, the company hover card and toasts are included.

---

## 4. Files

- `src/index.css`: Figma primitives, role tokens, `ts-*` text styles, `.v2` scope
- `src/v2/icons.ts`: MingCute icons by their Figma names
- `src/v2/ui.tsx`: shared primitives and status maps (`APP_STATUS`, `REPLY`, `MAIL`)
- `src/v2/art.tsx` (Figma mail illustrations)
- `src/v2/Shell.tsx`, `Overview.tsx`, `Matches.tsx`, `Applications.tsx`, `Inbox.tsx`, `Schedule.tsx`
- `src/v2/Autopilot.tsx`, `Answers.tsx`, `JobSearch.tsx`, `Analytics.tsx`, `Settings.tsx`, `Feedback.tsx`
- `src/v2/form.tsx`: shared form pieces
- `src/v2/Landing.tsx`: landing and pricing pages
- `src/v2/avatar.tsx`, `src/v2/avatar-engine.ts`: the Autopilot avatar (Avatar Studio engine)
- `src/v2/tooltip.tsx`: the app's tooltip layer (`data-tip`)
- `src/v2/apply.tsx`: the "Add a role" dialog (link or pasted description)
- `src/v2/related.tsx`: Related list, company hover card, `useRelated`
- `src/v2/pickers.tsx`, `src/v2/places.tsx`: suggestion chips, money field, resume picker; titles, places, currencies, typo matching
- `src/v2/screens.tsx`: the real app pages on the landing, with the demo account's data in their own query client
- `src/v2/Auth.tsx`, `src/v2/Onboarding.tsx`: sign up, log in, and the three onboarding steps
- `src/v2/charts.tsx`: PairBars, WeekLine (Liveline), Columns (Overview bars), Tip, Legend
- `src/v2/profile-fields.tsx`: the application profile sections (onboarding and Settings → Profile)
- `src/App.tsx`: `ByBuild` routing, `/schedule`, and `/interviews` → `/schedule` in Suggested
- `src/lib/api.ts`, `mock/mock-api.ts`: delete routes for mail and cover letters

### Not in the Figma: resume picking, Add a role, sidebar badges

- **Settings → Resumes → "Picking a resume"**: two switches, *Pick the best resume for each role* and *Don't apply if my resume doesn't fit the role*. They're stored on Autopilot (`pickBestResume`, `skipOnResumeGap`, proposed fields) but apply to roles you add yourself too. The first is disabled when you have only one resume.
- **Matches**: a Resume column, plus a Resume section in the panel where you can change which resume is sent (`PATCH /matches/:id`, proposed). Each match has `resumeId`, `resumeWhy` and an optional `resumeGap`. With the second switch on, a match that has a gap shows "No resume fits" in orange and the panel button reads "Apply anyway".
- **Add a role** (`src/v2/apply.tsx`, opened by every page's Apply button): *Paste a link* or *Paste the description* (title, company, description, optional link). Pasting a description into the link field moves it across and switches modes. A role with no link is tracked, and Iris prepares the resume and answers for you to send (proposed behaviour). `POST /jobs/apply` now also takes `jobTitle`, `companyName` and `jobDescription`.
- **Sidebar badges**: red pills for things Iris is waiting on you for (blocked applications, unanswered Answer bank questions, emails that need a reply); grey counts for things that are only new (matches to review, unread email). The collapsed rail shows a dot, with the reason in its tooltip.
- **One panel, no stacking**: when an application needs you, its questions are answered inside its own side panel (with "Also save to my Answer bank", on by default). The old sheet that opened on top and repeated the title and status is gone. Anything too big for the panel links to its own page.
- **Panels sit beside the page from 1280px wide** (was 1536px); below that they float over it. The Schedule calendar can shrink to 620px so the whole week still fits next to a panel.
- **Chips** (Figma node 1384:18117, Autopilot Preferences): every pick-one or pick-many choice uses `chip()` in `form.tsx`: Purple/400 with white text when on, Grey/50 with Grey/600 when off, no border or check. Used by Work arrangement, Seniority, Posted within (was tabs), the profile's Yes/No questions (was a segmented control) and the questions in an application's panel.

## Filled cards, the Apply window, and asking once

- **Cards** (`card()` in `form.tsx`): r24, 24px, no outline. Grey/25 at rest, Purple/50 for the one in use, taken from "How much Iris decides". A white r16 panel sits inside when there's a list or a form. Used by Plans, Connections, resume rules, Account, Analytics, Answer bank, Find jobs and the email preview. Fields, tables and the Overview stats keep the outlines drawn in the Figma.
- **Sections** (`Section`, `Head`, `Blocks`): title and a Grey/400 line, no rule under it; a hairline between sections, as on Decision & Limits.
- **Windows** (`modal.tsx`): centred on a 50% black page. Apply is landscape with a grey column for the two ways in. Upgrade uses the same plan cards as Settings and the landing page (`plans.tsx`).
- **Asked once:** work arrangement and salary are only in the job search (onboarding step 3, Autopilot). `syncProfile` copies them to the application profile, since forms ask for them too.
- **Names:** onboarding starts from the name and email on the account. **Google sign-in is proposed** (`POST /auth/google` in the mock; a redirect in production).
- **Phone** (`phone.tsx`, libphonenumber-js): the flag follows the number; saved as +2348012345678.
- **Resume picker:** "Pick automatically" is the first choice in Apply and Autopilot (proposed `pickBestResume` on `POST /jobs/apply`).
- **Dropdowns** hug their rows, keep their width and side while you search, and grey out what's already picked with an ×.

## Not in the Figma: live view, salary range, answer help, session emails

- **Onboarding.** One step track. The profile's four sections are pages of step 2 ("Profile 2 of 4"), with no second set of tabs and no card around the form. Links typed without `https://` get it added.
- **Live view** (`/applications/:id/live`, `src/v2/Live.tsx`). Opened from "Watch live" on an application that is Applying. Three ways to step in: change an answer in the list, leave a note, or take over the browser and hand it back. Nothing sends while you have control. The picture is the existing `/jobs/:id/live-view` URL. Proposed API: `GET/POST /jobs/:id/live` (state, control, fields, notes), a pause and resume signal in the worker, and dropping Kernel's read-only flag while the person has control.
- **Salary range** (`SalaryRange` in `pickers.tsx`). Currency, from, to. Used in Find jobs, Autopilot, onboarding and the profile. A role matches when its pay overlaps the range; roles with no listed pay stay in. Proposed API: `salaryMin`, `salaryMax`, `currency` on `/jobs/search`, `salary` on each result, `targets.salaryMax` on Autopilot.
- **Answer help** (`answer-help.tsx`). Improve, Shorter, More formal, or "Help me answer", which asks two or three small questions. It may only reword what the person wrote. Proposed API: `POST /answers/improve`. The mock uses simple text rules, not a model.
- **Session emails** (Autopilot, Emails tab). After every session, only when needed, or never. Proposed API: `emailWhen` on Autopilot and a mail sender; there isn't one yet.
