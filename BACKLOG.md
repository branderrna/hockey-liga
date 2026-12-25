# Backlog

Work the site is deliberately shaped for but that cannot be finished yet,
usually because the data does not exist. Each entry says what is blocking it
and what to change when the block clears.

## Completed 2026/1 ligas

Super, Veterans, Social, Youth U14 Boys and Youth U14 Girls are completed ligas.
Their immutable fixtures and teams remain in the `2026/1` Google Sheet tab and are
loaded server-side when a completed liga is opened. They use the same `/liga/<slug>`
routes as ongoing ligas, with `?season=2026-1`, and are tagged `completed` under
2026 in the sidebar.

The frontend does not contain a generated archive snapshot. A season becomes
completed when `HELPER` moves past it; see "Rolling over to a new season" in
[docs/fixtures-refresh.md](docs/fixtures-refresh.md). Do not copy its fixture rows
into `src/data` or the current-season refresh workflow.

## Score at abandonment for postponed games

The sheet has `PP` and `PP Score` columns that
[`scripts/refresh-fixtures.ts`](scripts/refresh-fixtures.ts) does not read.
For an abandoned game the sheet records `Score = PP` and, separately,
`PP Score = 1-0` — the score when play stopped.

Right now that only survives as prose inside the note ("1-0 before
Postponed"), so it cannot be displayed distinctly or reasoned about. Reading
those columns into the `Match` type would let the schedule show the
abandonment score without relying on how the note happens to be worded.

Not urgent: no standings depend on it, since abandoned games are excluded
from `isPlayed`.

## Unresolved Premier team names

Nine Premier fixtures name their sides by finishing position — `1ST` through
`9TH` — rather than by club. They are placeholders for games seeded off an
earlier stage. 17 matches currently have at least one such side.

The refresh script keeps them as text (`homeId` / `awayId` are `null`) and
warns on each run, which is the correct behaviour: the fixture still shows,
but it is not attributed to a team, so it cannot skew a standings row.

**Blocked on:** the sheet only names the clubs once the seeding stage is
decided. Nothing to change in code — the names resolve on the next refresh
once the sheet is updated.

Such a round is deliberately kept out of the table switcher until its clubs are
named — see `tableRoundsOf` — because a table of every team on zero would
otherwise be the first thing a visitor saw. The fixtures still show in the
schedule throughout.

## A second round that starts a fresh table

Today a numbered round continues the one before it. Super and Premier both run
a second round where the table carries forward and only the fixtures change,
with the top half playing among themselves and the bottom half likewise, so
`standingsFor` counts every round up to the one asked for and the site shows
one table throughout. The halves are a scheduling detail, not a division of the
league: a side from the bottom half can finish above one from the top, which is
exactly what a table per half would hide. The 2026/1 Super season did it — SA
Alumni were 7th after Round 1 and finished 5th, above Masters O50s who were 5th.

A future season may instead run its second round as separate pools with their
own tables, starting from zero. That is a different competition shape, not a
display option, and it cannot be inferred: a round with two pools looks
identical either way, and only the league knows whether the points reset. Note
that pool detection and per-pool tables were built and then removed once the
continuation rule was understood, so this starts from nothing rather than from
a switch — see the 0.8.0 entry in CHANGELOG.md.

**Blocked on:** a season that actually does it, and a way for the sheet to say
so. When it happens, make it a property of the season rather than a branch in
`standingsMatches` — the `seasons` list in `league.ts` is the place that already
describes a season's shape.
Do not guess it from the fixtures.

## Team logos

The schedule and standings show team names only. Crests were mentioned as
something to supply later; the row layouts leave room for a small mark beside
the name in both views.

**Blocked on:** no logo assets yet.

## Grammar for non-Notes fixture columns

`docs/notes-grammar.md` specifies only the `Notes` field. The other fixture
columns need a clear source of truth for accepted formats and values,
blank/optional cases, and cross-column rules, so editors and code do not have to
infer validity from current rows.

**Blocked on:** league operations agreeing the field-level rules, legacy
exceptions, and which violations should block a refresh versus be warnings.
Once settled, document rules by header (not physical column position) and add
focused validation/tests. Keep the Notes grammar and its Notes-only audit scope
separate.

## Per-season fixture date bounds

`src/data/league.ts` currently owns `SEASON_START` and `SEASON_END`, while
`scripts/refresh-fixtures.ts` stamps the yearless Sheet dates from the start date
and `scripts/validate-fixtures.ts` rejects matches beyond the end. A valid
schedule extension can therefore stop the entire refresh until code is changed.

**To change:** make the active season's year and bounds explicit season
configuration read by the refresh and validator. Keep calendar-date and
season-range checks, but let league operations extend the season without a code
PR. Do not derive the end solely from the last fixture row: that can hide an
omitted fixture or accept a plausible typo.

**Blocked on:** choosing the configuration owner and schema; source-Sheet
configuration is preferred for routine schedule changes.

## Refresh-trigger health monitoring

The live refresh depends on the Sheet edit/debounce trigger, with a daily GitHub
schedule as a safety net. In the recent stale-results case, the workbook was
modified after the last refresh but no newer workflow run was visible before the
manual refresh. The available evidence does not establish whether the Apps
Script trigger failed or the change did not invoke it.

**To change:** correlate a live-source revision/fingerprint with its workflow
run, generated-data commit, and downstream deploy. Alert if a pending live change
has no matching refresh or deploy within the expected window; retain the
last-known-good data and daily fallback.

**Blocked on:** choosing the freshness target and alert destination, and
checking Apps Script executions before attributing the incident to the trigger.
