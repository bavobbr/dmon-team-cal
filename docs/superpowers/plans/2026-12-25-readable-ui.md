# Readable UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make attendance readable at a glance on phone and laptop, starting with "who is coming to the next match?".

**Architecture:** One pure module (`src/lib/attendance.ts`) decides what each attendance record means; the table, the new cards and the legend all render from it. The server picks what the default view shows, so page and Excel download always agree. Phone and desktop layouts are both rendered and switched with CSS at 700px, so nothing jumps while loading.

**Tech Stack:** SvelteKit 2 + Svelte 5 runes, TypeScript, plain CSS, Node 22 test runner.

**Spec:** `docs/superpowers/specs/2026-12-25-readable-ui-design.md`

## Global Constraints

- No new npm dependencies. UI copy is Dutch.
- Existing URLs and parameters keep working: `?from=season`, `?section=`, `?kind=`, and `/team/<unknown id>` renders without crashing.
- Status colours: green `#1B7F55`, red `#C0321A`, amber `#F5A623` with `#111827` on it. Never colour alone.
- No text under 13px (`0.8125rem`), contrast at least 4.5:1, tap targets at least 44px under 700px.
- `src/lib/attendance.ts`, `teams.ts` and `season-range.ts` have no runtime imports, so tests run on plain Node.
- The repo is public and players are often minors: made-up names in tests and docs, never commit screenshots or page snapshots.
- **Check** means tests and build side by side: `npm test & t=$!; npm run build & b=$!; wait $t && wait $b`. Expected: `# fail 0` and `✔ done`.
- Commit after each task on branch `readable-ui`.

## Review Focus

- Outdoor team in January or February: the new half-season has no matches yet; the last autumn matches must show. Task 4 test.
- A match that started earlier today: it must not be presented as the next match. Task 1 test `cardOrder`.
- A reason that is only spaces, or very long: spaces count as no reason (Task 1 test); long text wraps inside the card (Task 5 check).
- `localStorage` blocked, corrupt, or naming a team that no longer exists: the home page works and skips it. Task 6 tests.
- Some teams fail during "alle ploegen": the file still downloads and the missing teams are named. Task 7 check.

---

### Task 1: Status logic and visual base

**Files:**
- Create: `src/lib/attendance.ts`, `src/lib/attendance.test.ts`
- Create: `src/lib/components/StatusMark.svelte`, `src/lib/components/Legend.svelte`, `static/favicon.svg`
- Modify: `src/app.css`, `src/app.html` (icon link; `favicon.png` does not exist), `package.json` (test glob `"src/lib/**/*.test.ts"`, quoted), `.gitignore` (add `.playwright-mcp/`)

**Interfaces, produced by `attendance.ts`:**
```ts
type Status = 'yes' | 'no' | 'excused' | 'open' | 'none';
interface Tally { yes: number; no: number; open: number }   // no includes excused
const STATUS_LABEL: Record<Status, string>;                  // wording from the spec table
statusOf(att: Attendance | undefined): Status                // 42028 yes, 42038 no/excused, 42033 open, else none
reasonOf(att: Attendance | undefined): string | null         // trimmed; blank → null
tally(atts: Iterable<Attendance | undefined>): Tally
groupPlayers(rows: PlayerRow[], eventId: number): { open: PlayerRow[]; absent: { row: PlayerRow; reason: string | null }[]; present: PlayerRow[] }
cardOrder<C extends { start: string; isPast: boolean }>(columns: C[]): C[]   // upcoming ascending, then past descending
latestIndex(columns: { isPast: boolean }[]): number          // last past column; 0 when none
```
`StatusMark` takes `{ status: Status }` and renders a 22px mark with `STATUS_LABEL` as accessible text. `Legend` takes no props.

- [ ] **Step 1: Write failing tests** (`att(type, comment = null)` builds a record):
```ts
assert.equal(statusOf(att(42038)), 'no');
assert.equal(statusOf(att(42038, 'Ziek')), 'excused');
assert.equal(statusOf(att(42038, '   ')), 'no');
assert.equal(statusOf(att(42033)), 'open');
assert.equal(statusOf(undefined), 'none');
assert.deepEqual(tally([att(42028), att(42038, 'Ziek'), att(42038), att(42033), undefined]), { yes: 1, no: 2, open: 1 });
// cardOrder: A past yesterday, B started this morning, C tomorrow, D next week
assert.deepEqual(cardOrder([A, B, C, D]), [C, D, B, A]);
assert.equal(latestIndex([A, B, C, D]), 1);
assert.equal(latestIndex([C, D]), 0);
```
Plus one `groupPlayers` test: each player lands in one group, players without a record in none, and the reason is passed on.
- [ ] **Step 2: Run `npm test`.** Expected: FAIL, `attendance.ts` not found.
- [ ] **Step 3: Implement** the module, then the two components and CSS variables `--status-yes`, `--status-no`, `--status-excused`, `--status-open`. Set `--color-text-muted: #4b5563` and a global `:focus-visible` outline of 2px `#0A79B2`.
- [ ] **Step 4: Check**, then commit "Add shared attendance statuses with readable marks".

### Task 2: Readable table

**Files:** Modify `src/lib/components/AttendanceTable.svelte`

**Interfaces:** Consumes Task 1. Props stay the same, plus `scrollToLatest?: boolean` (default false).

- [ ] **Step 1: Replace dots with `StatusMark`** and drop the component's own IDs, colours and reason logic. Keep the reason tooltip, and also open it on tap. Render `Legend` above the table.
- [ ] **Step 2: Totals.** Replace the `9 / 2 / 0` column with three columns "Aanw.", "Afw." and "Open", and the footer row with three rows "Aanwezig", "Afwezig" and "Nog open". Replace the ✓ behind a name with "`n` open" when n > 0. `counts`, `dimmed` and `showRate` keep their meaning.
- [ ] **Step 3: Keep headers in view.** The wrapper gets `max-height: 85dvh; overflow: auto`; header cells `position: sticky; top: 0`; the top-left cell sticks both ways, above the rest. Under 700px the name column is `8.5rem` wide and wraps.
- [ ] **Step 4: Scroll to latest.** With `scrollToLatest`, on mount and when `columns` changes, set the wrapper's `scrollLeft` so column `latestIndex(columns)` and the one after it are visible. Never scroll the page itself.
- [ ] **Step 5: Header text.** At least 13px, with "Thuis" / "Uit" written out in neutral text instead of a red or blue T / U (in `src/routes/team/[groupId]/+page.svelte`). Pass `scrollToLatest={data.from === 'season'}` on both team pages.
- [ ] **Step 6: Check**, view a season page at 390px and 1366px, then commit "Make the attendance table readable".

### Task 3: Say which team this is

**Files:**
- Create: `src/routes/team/[groupId]/+layout.server.ts`, `src/routes/team/[groupId]/+layout.svelte`, `src/routes/+error.svelte`
- Modify: `src/lib/components/TeamToolbar.svelte`, `src/routes/+layout.svelte`, both team `+page.svelte` files

**Interfaces:** Produces `data.team: Group | null` for every page under `/team/[groupId]`, from `fetchGroup(Number(params.groupId))`.

- [ ] **Step 1: Team heading.** The layout shows "← Ploegen", the name as `<h1>` and the category beside it. Unknown team: "Onbekende ploeg". Remove the back link from the toolbar.
- [ ] **Step 2: Titles** `{team} – Wedstrijden` and `{team} – Trainingen`. Rename the "Vandaag" label to "Komend".
- [ ] **Step 3: Waiting and errors.** A thin bar under the header while `navigating.to` (from `$app/state`) is set. `+error.svelte` says "Deze pagina kon niet geladen worden. Twizzit antwoordt misschien niet." with links "Opnieuw proberen" and "Naar alle ploegen".
- [ ] **Step 4: Check**, open `/team/999999` (renders "Onbekende ploeg", no 500), then commit "Show the team name on team pages".

### Task 4: Default views that are never needlessly empty

**Files:**
- Modify: `src/lib/server/season-range.ts` and `.test.ts`, `src/lib/server/season.ts`, `src/lib/server/team-data.ts`
- Modify: the page and download routes for matches and trainings (4 files)

**Interfaces, produced by `team-data.ts`:**
```ts
type View = 'default' | 'fallback' | 'season';
loadMatchView(groupId: number, season: boolean, indoor: boolean): Promise<TeamData & { view: View }>
loadTrainingView(groupId: number, season: boolean, indoor: boolean): Promise<TrainingData & { view: View }>
```

- [ ] **Step 1: Move `brusselsNow` and `getRecentRange`** unchanged to `season-range.ts`, re-exported from `season.ts`. Add tests:
```ts
// 28 Feb still reaches the matches played before the winter break
assert.deepEqual(getRecentRange(150, new Date('2027-02-28T12:00:00Z')), { from: '2026-10-01', to: '2027-02-28' });
// 00:30 in Brussels is already the next day
assert.equal(getRecentRange(0, new Date('2027-01-01T23:30:00Z')).to, '2027-01-02');
```
- [ ] **Step 2: Implement the views.** `default` keeps today's ranges, but "today" now comes from `brusselsNow()` instead of UTC. Without columns, load `getRecentRange(150)` and keep the last 3 matches or 4 trainings. Cut the list **before** `buildRows`, so guest players of dropped matches do not appear as empty rows.
- [ ] **Step 3: Use them in all four routes**, so a download holds exactly what the page shows. `/download/all` keeps calling `loadTeamData` and `loadTrainingData` with a range.
- [ ] **Step 4: Show the spec's sentence** above a `fallback` view. Nothing found at all: keep the current empty text.
- [ ] **Step 5: Check**, open an outdoor team without upcoming matches (3 matches and the sentence) and its download (the same 3), then commit "Show the latest activities when none are planned".

### Task 5: Cards on phones

**Files:** Create `src/lib/components/ActivityCards.svelte`; modify both team `+page.svelte` files

**Interfaces:** Consumes `cardOrder`, `groupPlayers`, `tally`. Props: `{ columns: C[]; rows: PlayerRow[]; title: (col: C) => string; wide: 'first' | 'none' }`, where `wide` is what stays visible from 700px up.

- [ ] **Step 1: Build the card** as `<details>`, the first one `open`. Summary: date, title, and "9 aanwezig · 2 afwezig · 1 open". Body: "Nog open" (past: "Geen antwoord"), "Afwezig" with reasons in brackets, "Aanwezig". Leave out empty groups. Long reasons wrap.
- [ ] **Step 2: Use it** when `view !== 'season'`. Matches: title "Dender U14B-1 · Thuis", `wide="first"` when the first card is upcoming, else `"none"`. Trainings: title is the name, `wide="none"`. Under 700px the table is hidden in these views; in the season view only the table shows.
- [ ] **Step 3: Check** at 390px: the next match's three groups are readable without sideways scrolling (`document.documentElement.scrollWidth <= innerWidth`), also with a 200-character reason typed into the page. At 1366px: one card plus the table. Commit "Show a card per activity on phones".

### Task 6: Find your team

**Files:** Create `src/lib/teams.ts`, `src/lib/teams.test.ts`; modify `src/routes/+page.svelte`, `src/routes/team/[groupId]/+layout.svelte`

**Interfaces, produced by `teams.ts`:**
```ts
interface RecentTeam { id: number; name: string }
matchesTeam(name: string, query: string): boolean            // ignores case, spaces, dashes
addRecent(list: RecentTeam[], team: RecentTeam): RecentTeam[] // newest first, unique by id, max 3
parseRecent(json: string | null, known: Set<number>): RecentTeam[] // [] for bad data; drops unknown IDs
```

- [ ] **Step 1: Write failing tests:**
```ts
assert.ok(matchesTeam('U14B - 1', 'u14b1'));
assert.ok(matchesTeam('U14B1-indoor', 'U14B 1'));
assert.ok(!matchesTeam('U14G-1', 'u14b'));
assert.ok(matchesTeam('Dames', ' '));
assert.deepEqual(addRecent([a, b, c], b), [b, a, c]);
assert.deepEqual(addRecent([a, b, c], d), [d, a, b]);
assert.deepEqual(parseRecent('{oops', known), []);
assert.deepEqual(parseRecent('{"id":1}', known), []);
assert.deepEqual(parseRecent(JSON.stringify([a, gone]), known), [a]);
```
- [ ] **Step 2: Run `npm test`** (FAIL, module not found), then implement.
- [ ] **Step 3: Record a visit** in the team layout under key `dmon-recent-teams`, only when `data.team` is known. Wrap every `localStorage` call in `try`.
- [ ] **Step 4: Home page.** Filter box labelled "Zoek je ploeg"; "Laatst bekeken" above the list, hidden when empty or while filtering; sections without a hit are hidden; no hits: `Geen ploeg gevonden voor "…"`. One `<h1>`, with "Indoor" as `<h2>` and categories one level below. Team links at least 44px high under 700px.
- [ ] **Step 5: Check**, then commit "Add a team filter and recently viewed teams".

### Task 7: Exports that report problems

**Files:** Modify `src/routes/download/all/+server.ts`, `src/routes/+page.svelte`

**Interfaces:** The `done` message gains `failed: string[]` (team names).

- [ ] **Step 1: Server.** Log each team's error and collect its name. If every team failed, send `error` instead of an empty file. Stop sending `String(e)` to the browser; log it.
- [ ] **Step 2: Client.** Move the buttons into a closed `<details>` "Excel-exports" per section. On `error` or a lost connection, the window stays with "De export is mislukt. Twizzit antwoordt misschien niet.", "Opnieuw proberen" and "Sluiten". When `failed` is not empty, the file downloads and the window says "Niet in het bestand, want niet geladen: …".
- [ ] **Step 3: Check** three cases on a local build: a normal export; the server stopped halfway (error window); and one team forced to fail with a temporary `throw`, removed before committing (file plus its name). Commit "Report failed exports".

### Task 8: Final check

**Files:** Modify `README.md` (views, statuses, project structure)

- [ ] **Step 1: Check**, then run the build with `.env` and a throwaway `LOGIN_USER` / `LOGIN_PASSWORD`.
- [ ] **Step 2: Browser pass** at 390px and 1366px, loading pages side by side: home, an indoor team with upcoming matches, an outdoor team without, both tabs, season view, `/team/999999`. Expected: no console errors, no sideways page scroll, no text under 13px, everything reachable by keyboard.
- [ ] **Step 3: Compare numbers.** For one team, the totals on the season page equal those in its Excel download.
- [ ] **Step 4: Clean up** screenshots and snapshots (they hold player names), then commit "Document the new views".
