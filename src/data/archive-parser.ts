import { parseCsv, parseFixtureRows } from "./fixture-parser.ts";
import { CATEGORY_TO_DIVISION, teamResolverFor, teamsIn } from "./league.ts";
import type { CompetitionDataset } from "./competition.ts";
import type { Season } from "./types.ts";

export type ArchiveParse = {
  dataset: CompetitionDataset;
  /** Rows the source could not be read from, in sheet order, for display. */
  issues: string[];
};

/**
 * Parse the completed-season Sheet tab into the shared view model.
 *
 * A row this cannot read is dropped and reported rather than thrown, because
 * nothing stands between an edit to that tab and the live site: it is read on
 * request, with no refresh script, no test run and no deploy in between. One
 * mistyped score would otherwise take the whole completed season down at once.
 * The rows that survive are still trustworthy — a row is only ever skipped
 * whole, never half-read — so the season renders minus what was unreadable,
 * and the page says how much is missing.
 *
 * A header that no longer names Home, Score and Away still throws, from
 * `parseFixtureRows`. That is not one bad row: it means the tab is not a
 * fixture list any more, and rendering an empty season would be a worse lie
 * than failing.
 */
export function parseArchiveCsv(csv: string, season: Season): ArchiveParse {
  const parsed = parseFixtureRows(parseCsv(csv), {
    seasonYear: season.year,
    categoryToDivision: CATEGORY_TO_DIVISION,
    resolveTeamId: teamResolverFor(season),
    rowConflicts: "skip",
  });

  const issues = [
    ...parsed.skippedRows,
    ...[...parsed.unresolvedTeams].map((team) => `unmatched team name: ${team}`),
  ];

  return {
    dataset: {
      teams: teamsIn(season, parsed.matches),
      matches: parsed.matches.sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          a.time.localeCompare(b.time) ||
          a.no - b.no ||
          a.id.localeCompare(b.id),
      ),
    },
    issues,
  };
}
