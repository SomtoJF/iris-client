# Iris redesign (Suggested build)

A standalone prototype of the redesigned Iris web app, built from the Figma file
"Vibe-coded Designs" (Section 2). It lives apart from `src/` so the current app is
unaffected; nothing here is wired into the root build.

## Run it

```bash
cd redesign
npm ci
npm run dev
```

Open http://localhost:5275/demo to sign in as a sample user. The account menu (bottom
left) has a **Filled / Empty** switch to see every screen with and without data.

## What's inside

- `src/v2/`: the redesigned shell and screens (Overview, Matches, Applications, Inbox,
  Schedule, Autopilot, Answer bank, Find jobs, Analytics, Settings, Feedback).
- `src/` (outside `v2/`): marketing, auth and onboarding pages, plus shared data hooks.
- `mock/`: an in-memory fake API served by the dev server at `/__mock`. Matches,
  Autopilot, Answer bank, Inbox sync and Interviews need endpoints iris-api doesn't
  have yet; the mock shows the shapes they'd need. Set `VITE_API_URL` to use a real API.
- `FIGMA-NOTES.md`: how the Figma file was translated, where it was inconsistent and
  what was chosen, and the roadmap.
