# Readable UI — design

## Why
Coaches open this tool to answer one question: who is coming to the next match, and who still
has to answer? On a phone that is hard today: one match column fits on the screen, "not answered"
looks like "no data", and the page does not say which team it shows.

## Goals
- The answer for the next match is readable on a phone without scrolling sideways.
- Every status can be told apart without colour and without hovering.
- A page always says which team and period it shows, and is never empty when there is something to show.
- It looks like a tool: calm, compact, high contrast. No decoration, no animation beyond a loading bar.

## Non-goals
- Editing attendance, messaging players, accounts per coach, dark mode.
- The contents and layout of the Excel files. Existing URLs and parameters keep working.

## Approaches (phone view)
- **A. A card per activity on phones, table on wider screens (recommended).** Answers the question
  directly and shows reasons as text. Costs one extra component.
- B. Only a narrower table: less work, but still sideways scrolling and hidden reasons.
- C. Cards everywhere: loses the overview across matches that the table gives on a laptop.

## Design

### Status, the same everywhere
| Status | Mark | Meaning |
|---|---|---|
| Aanwezig | white ✓ on green `#1B7F55` | present |
| Afwezig | white ✕ on red `#C0321A` | absent, no reason |
| Afwezig met reden | dark ✕ on amber `#F5A623` | absent, reason given |
| Nog open | grey `?` in a dashed outline | invited, no answer yet |
| Niet uitgenodigd | muted `–` | no attendance record |

A legend stands above every table. Totals say "aanwezig / afwezig / open" in words instead of `9 / 2 / 0`.
Afwezig includes afwezig met reden, as it does today.

### Team page
```
← Ploegen
U14B1-indoor                      Indoor bovenbouw
[Wedstrijden] Trainingen          [Komend] Seizoen     Excel

za 2 jan 12:00 · Dender U14B-1 · Thuis
9 aanwezig · 2 afwezig · 1 open
  Nog open     Speler A
  Afwezig      Speler B (ziek), Speler C
  Aanwezig     Speler D, Speler E, …
▸ za 9 jan 10:00 · Gantoise · Uit      8 aanwezig · 1 afwezig · 3 open
```
- Default view, under 700px: cards. The first is open, the others open on tap. Upcoming activities
  come first (soonest on top), then past ones (latest on top).
- Default view, 700px and wider: matches show the next match's card above the table; trainings show the table.
- Seizoen: always the table. It opens scrolled to the latest played activity.
- Table: dates and names stay in view while scrolling. The ✓ behind a name is replaced by "2 open"
  behind players who still have to answer.
- "Vandaag" becomes "Komend"; its URL does not change.

### Never empty without reason
No upcoming matches → the last 3 played, under "Geen wedstrijden meer gepland in deze seizoenshelft.
Dit waren de laatste." (indoor: "in dit indoorseizoen"). No training in 4 weeks → the last 4, under
"Geen trainingen in de afgelopen 4 weken. Dit waren de laatste." Both look back 150 days, across the
half-season boundary, so outdoor teams still show their November matches in February.

### Home page
- A filter box on top. `u14b1` finds "U14B - 1" and "U14B1-indoor".
- "Laatst bekeken": the last 3 teams opened on this device (team ID and name only).
- Exports move into a closed "Excel-exports" block per section, below the teams.

### Exports
- A failed export says so and offers "Opnieuw proberen".
- Teams that could not be loaded are named after the download. Today they are silently left out.

### Look
System font, 16px body, nothing under 13px, text contrast at least 4.5:1, tap targets at least 44px on
phones, visible keyboard focus. The navy header and blue links stay.
