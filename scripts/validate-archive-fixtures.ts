import assert from "node:assert/strict";

import { parseArchiveCsv } from "../src/data/archive-parser.ts";
import { bracketsOf, isKnockoutRound, isPlayed } from "../src/data/competition.ts";
import { completedSeasons } from "../src/data/league.ts";
import type { CompetitionDataset } from "../src/data/competition.ts";
import type { DivisionId, Season } from "../src/data/types.ts";

const SHEET_ID = "1xD2Yc5dJAlNe82Zps3b3bpT23XGXDl5hlOkGDum3vDA";

const expectedDivisionCounts = {
  super: 85,
  veterans: 70,
  social: 94,
  "u14-boys": 49,
  "u14-girls": 24,
} as const;

/**
 * The shape each bracket chart has to keep: a championship tree that narrows
 * 4-2-1, and the losers' brackets beside it. A stage count that moves means
 * the source rows changed, and the connectors would be drawn from a guess.
 *
 * Every chart in a division carries the same columns, so the leading zeroes
 * are load-bearing: they are what puts the semi-finals of a 5th-8th bracket
 * under the semi-finals of the championship instead of under its first round.
 */
const expectedBrackets: Partial<Record<DivisionId, [string, number[]][]>> = {
  social: [
    ["Championship", [3, 4, 2, 1]],
    ["5th–8th place", [0, 0, 2, 1]],
    ["9th–11th place", [0, 0, 0, 3]],
  ],
  "u14-boys": [
    ["Championship", [4, 2, 1]],
    ["5th–8th place", [0, 2, 1]],
  ],
  "u14-girls": [
    ["Championship", [2, 2, 1]],
    ["5th–6th place", [0, 0, 1]],
  ],
};

const expectedShootouts = [
  {
    id: "m-2026-05-16-1900-delta-barkerites-orient-sit-oldham",
    homeGoals: 2,
    awayGoals: 2,
    shootoutHomeGoals: 2,
    shootoutAwayGoals: 1,
  },
  {
    id: "m-2026-06-13-1800-ccab-lion-city-hockey-flickers-varsity-sports-club",
    homeGoals: 2,
    awayGoals: 2,
    shootoutHomeGoals: 4,
    shootoutAwayGoals: 5,
  },
];

/** What has to hold for every completed season the site reads. */
async function loadCompletedSeason(season: Season): Promise<CompetitionDataset> {
  const response = await fetch(
    `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${season.gid}`,
  );
  if (!response.ok) {
    throw new Error(`Failed to fetch ${season.label} sheet: ${response.status}`);
  }

  // The site drops a row it cannot read and says so on the page. This check is
  // the other half of that: it fails on the same rows, so a broken edit to the
  // Sheet is reported here instead of only being visible to whoever opens it.
  const { dataset, issues } = parseArchiveCsv(await response.text(), season);
  assert.deepEqual(issues, [], `rows in the ${season.label} Sheet could not be read`);

  // The menus list these without opening the tab, so a liga missing from either
  // side is a link to an empty page or a page with no link.
  assert.deepEqual(
    [...new Set(dataset.matches.map((match) => match.divisionId))].sort(),
    [...season.ligas].sort(),
    `${season.label} ligas do not match its Sheet`,
  );
  for (const match of dataset.matches) {
    assert.ok(
      match.date >= season.start && match.date <= season.end,
      `match outside ${season.label}: ${match.id}`,
    );
    if (!isPlayed(match)) continue;
    assert.ok(match.homeId && match.awayId, `played match is missing a team: ${match.id}`);
  }
  return dataset;
}

/** The finished 2026/1 season, whose exact shape is known. */
function checkSeason2026_1({ matches, teams }: CompetitionDataset) {
  const dataset = { matches, teams };
  assert.equal(matches.length, 322);
  assert.equal(teams.length, 43);

  for (const match of matches) {
    const hasShootoutHome = match.shootoutHomeGoals != null;
    const hasShootoutAway = match.shootoutAwayGoals != null;
    assert.equal(hasShootoutHome, hasShootoutAway, `shootout fields must be paired: ${match.id}`);
    if (!hasShootoutHome || !hasShootoutAway) continue;
    assert.equal(match.homeGoals, match.awayGoals, `shootout match must be tied: ${match.id}`);
    assert.ok(!match.postponed, `shootout match cannot be postponed: ${match.id}`);
    assert.notEqual(
      match.shootoutHomeGoals,
      match.shootoutAwayGoals,
      `shootout match must have a winner: ${match.id}`,
    );
  }

  for (const [divisionId, expectedCount] of Object.entries(expectedDivisionCounts)) {
    assert.equal(
      matches.filter((match) => match.divisionId === divisionId).length,
      expectedCount,
      `unexpected ${divisionId} match count`,
    );
  }
  assert.equal(matches.filter((match) => match.round && isKnockoutRound(match.round)).length, 53);
  assert.equal(matches.filter((match) => match.round === "PLAY-IN").length, 3);

  for (const divisionId of ["super", "veterans", "social", "u14-boys", "u14-girls"] as const) {
    assert.deepEqual(
      bracketsOf(dataset, divisionId).map((bracket) => [
        bracket.title,
        bracket.columns.map((column) => column.slots.length),
      ]),
      expectedBrackets[divisionId] ?? [],
      `unexpected ${divisionId} bracket shape`,
    );
  }

  assert.deepEqual(
    matches
      .filter((match) => match.shootoutHomeGoals != null)
      .map((match) => ({
        id: match.id,
        homeGoals: match.homeGoals,
        awayGoals: match.awayGoals,
        shootoutHomeGoals: match.shootoutHomeGoals,
        shootoutAwayGoals: match.shootoutAwayGoals,
      }))
      .sort((a, b) => a.id.localeCompare(b.id)),
    [...expectedShootouts].sort((a, b) => a.id.localeCompare(b.id)),
    "2026/1 source shootout records changed; inspect the Sheet before updating this contract",
  );

  console.log("2026/1 contract holds: 2 shootout results, 3 play-ins and every bracket shape.");
}

async function main() {
  for (const season of completedSeasons) {
    const dataset = await loadCompletedSeason(season);
    console.log(
      `Validated ${season.label} Sheet source: every row readable, ${dataset.matches.length} matches, ${dataset.teams.length} teams.`,
    );
    if (season.label === "2026/1") checkSeason2026_1(dataset);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
