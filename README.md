# D-Mon Team Calendar

A web app for **D-Mon Hockey Club** that shows match and training attendance per team, scraped live from [Twizzit](https://app.twizzit.com). Coaches can see at a glance which players confirmed, declined, or haven't responded yet for upcoming matches, look back at who came to training, and export the data to Excel.

---

## What it does

- Lists all active teams grouped by category (Onderbouw, Middenbouw, Bovenbouw, and the two indoor
  categories), with a filter and the teams opened last on this device
- Each team page has two tabs, **Wedstrijden** and **Trainingen**. Phones show a card per activity:
  who still has to answer, who is absent and why, who is coming. Wider screens show a
  players × activities table; for matches the next one also gets a card above it
- Statuses have their own mark, so they can be told apart without colour: ✓ aanwezig, ✕ afwezig,
  amber ✕ afwezig met reden, ? nog open, – niet uitgenodigd
- Activities are identified by Twizzit's `eventType`: 3 = Wedstrijd (Competitiewedstrijd and
  Oefenwedstrijd), 2 = Training — meetings, events and shifts are excluded
- **Wedstrijden** answers "who has indicated presence?": **Komend** (from today) or **Seizoen**
  (the current half-season). Without upcoming matches, Komend shows the last 3 played
- **Trainingen** answers "who came to train?": **Recent** (the last 4 weeks up to today) or
  **Seizoen**. Without trainings in those weeks, Recent shows the last 4. Coaches correct
  attendance in Twizzit after training, so past trainings show who actually came. Totals and the
  **%** attendance rate count only trainings that already started; planned trainings are greyed out
- Half-seasons run 1 August – 31 December and 1 January – 31 July; the one containing today is used
- The current Twizzit season is discovered at runtime, so a season rollover needs no code change
- Exports a single team to `.xlsx`: the match or training grid plus a flat **Data** sheet (one
  row per player per activity, with IDs, a real date column, the status and the reason the
  player gave) for analysis in other tools. For matches it also has the opponent and home/away
- Exports all teams at once to `.xlsx` (one sheet per team, plus a combined **Data** sheet) with
  a real-time progress bar; teams that could not be loaded, fully or partly, are named
  afterwards
- Exports a player list (ID, name, team) across all teams
- Protected by HTTP Basic Auth — single shared club password; an address is blocked for up to
  15 minutes after 20 wrong passwords

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | SvelteKit 2 + Svelte 5 (runes) |
| Runtime | Node.js 22 via `@sveltejs/adapter-node` |
| Styling | Plain CSS (no framework) |
| Excel export | `xlsx-js-style` |
| HTTP | Native Node 22 `fetch` |
| Deployment | Docker → Google Cloud Run |

---

## Project structure

```
src/
├── hooks.server.ts              # Basic Auth on every request
├── lib/
│   ├── types.ts                 # Shared TypeScript interfaces
│   ├── attendance.ts            # What an attendance record means: status, totals, card order
│   ├── teams.ts                 # Team filter + recently viewed teams
│   ├── table-scroll.ts          # Where the season table opens
│   ├── server/
│   │   ├── auth.ts              # Twizzit session cookie (2h cache, CSRF login)
│   │   ├── login.ts             # Basic Auth parsing + failed-login limiter
│   │   ├── constants.ts         # ORG_ID, fallback season ID, attendance type IDs
│   │   ├── season.ts            # Current-season discovery + half-season ranges
│   │   ├── activity-types.ts    # Subtype colours per family (Wedstrijd / Training types)
│   │   ├── site-fetch.ts        # Authenticated fetch + 10m URL response cache
│   │   ├── team-data.ts         # Main orchestrator: roster + matches/trainings + attendance
│   │   ├── view.ts              # Default range, or the latest activities when it is empty
│   │   ├── twizzit-api.ts       # HTML scrapers: groups, roster, activity feed (10m cache)
│   │   ├── twizzit-scrape.ts    # Parses window.initActivityDetails() JS objects (10m cache)
│   │   └── xlsx-builder.ts      # Builds styled Excel worksheets
│   └── components/
│       ├── ActivityCards.svelte    # One card per activity: open / afwezig / aanwezig
│       ├── AttendanceTable.svelte  # Shared players × activities grid
│       ├── Exports.svelte          # All-teams downloads with progress and errors
│       ├── Legend.svelte           # Explains the status marks
│       ├── StatusMark.svelte       # The mark for one status
│       └── TeamToolbar.svelte      # Wedstrijden/Trainingen tabs, range toggle, download
└── routes/
    ├── +error.svelte            # Error and not-found page
    ├── +page.server.ts          # Home: fetch & group all teams
    ├── +page.svelte             # Home: team filter, team list, exports
    ├── download/all/
    │   └── +server.ts           # SSE endpoint: all-teams Excel export, ?kind=match|training
    ├── download/roster/
    │   └── +server.ts           # Player list Excel export
    └── team/[groupId]/
        ├── +layout.server.ts    # Looks up the team; +layout.svelte shows its name
        ├── +page.server.ts      # Matches: load columns & rows, ?from= param
        ├── +page.svelte         # Matches: cards + attendance table
        ├── download/
        │   └── +server.ts       # Single-team match Excel (grid + Data sheet)
        └── trainingen/
            ├── +page.server.ts  # Trainings: ?from=season, default last 4 weeks
            ├── +page.svelte     # Trainings: cards + attendance table with %
            └── download/
                └── +server.ts   # Single-team training Excel (grid + Data sheet)
```

---

## How data is fetched

1. **Teams** — scraped from `/v2/ajax/group/search`, filtered to allowed categories
2. **Roster** — fetched from `/v2/ajax/group/profile?groupId=` — authoritative player list, avoids contamination from internal (club vs club) matches
3. **Matches / trainings** — fetched from `/v2/ajax/feed`, pre-filtered by the subtype colour of the wanted family
4. **Attendance** — fetched from `/v2/activity/details` per activity (max 8 at a time), parsed from an embedded `window.initActivityDetails({...})` JS object; `eventType` there decides match vs training
5. **Guest players** (`Gastspeler`) — discovered from activity contacts and merged into the roster

All Twizzit requests are cached for 10 minutes by URL.

---

## Running locally

### Prerequisites

- Node.js 22+
- A Twizzit account with access to the club

### Setup

```bash
git clone git@github.com:bavobbr/dmon-team-cal.git
cd dmon-team-cal
npm install
```

Create a `.env` file:

```env
SITE_USER=your_twizzit_username
SITE_PASSWORD=your_twizzit_password
LOGIN_USER=dmon
LOGIN_PASSWORD=your_chosen_app_password
```

### Dev server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and log in with the `LOGIN_USER` / `LOGIN_PASSWORD` credentials.

### Production build

```bash
npm run build
node build/index.js
```

---

## Deploying to Cloud Run

```bash
gcloud run deploy dmon-team-cal \
  --source . \
  --project dmon-team-cal \
  --region europe-west1 \
  --set-env-vars "SITE_USER=...,SITE_PASSWORD=...,LOGIN_USER=...,LOGIN_PASSWORD=..." \
  --allow-unauthenticated
```

- `--source .` builds the Docker image via Cloud Build (no local Docker needed)
- `--allow-unauthenticated` lets Cloud Run receive requests — the app's own Basic Auth gate handles access control
- Cloud Run injects `PORT` automatically; the Node adapter reads it
- The login limiter reads the client address from the last `X-Forwarded-For` entry
  (`ADDRESS_HEADER` / `XFF_DEPTH` in the `Dockerfile`). To check it after a deploy, enter a wrong
  password and compare the `[login] failed attempt from ...` log line with your own public IP

---

## Environment variables

| Variable | Description |
|---|---|
| `SITE_USER` | Twizzit login username |
| `SITE_PASSWORD` | Twizzit login password |
| `LOGIN_USER` | App Basic Auth username |
| `LOGIN_PASSWORD` | App Basic Auth password |
