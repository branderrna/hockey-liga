import assert from "node:assert/strict";
import test from "node:test";

import { parseArchiveCsv } from "../src/data/archive-parser.ts";
import { seasons, teamResolverFor } from "../src/data/league.ts";
import type { Season } from "../src/data/types.ts";

const seasonOf = (label: string): Season => {
  const season = seasons.find((item) => item.label === label);
  assert.ok(season, `${label} is not listed`);
  return season;
};
const first2026 = seasonOf("2026/1");

test("parses completed-liga data from the Sheet format without a snapshot", () => {
  const csv = [
    "No.,Day & Date,Venue,Time,Category,Home,Score,Away,PP,Notes,Round,Shootout Score",
    '1,"Saturday,_07 Feb",CCAB,1900,SOCIAL,EAGLES,2 - 2,TORNADOS,,,QF1,2 - 1',
    '2,"Sunday,_08 Feb",CCAB,1000,U14 Boys,ORA,PP,ST ANDREW\'S,,Postponed,,,',
  ].join("\n");

  const { dataset, issues } = parseArchiveCsv(csv, first2026);
  assert.deepEqual(issues, []);
  assert.equal(dataset.matches.length, 2);
  assert.equal(dataset.teams.length, 4);
  assert.deepEqual(dataset.matches[0], {
    id: "m-2026-02-07-1900-ccab-eagles-tornados",
    no: 1,
    divisionId: "social",
    date: "2026-02-07",
    time: "19:00",
    venue: "CCAB",
    homeId: "social--eagles",
    awayId: "social--tornados",
    homeName: "EAGLES",
    awayName: "TORNADOS",
    homeGoals: 2,
    awayGoals: 2,
    postponed: false,
    note: null,
    round: "QF1",
    shootoutHomeGoals: 2,
    shootoutAwayGoals: 1,
  });
  assert.equal(dataset.matches[1]?.divisionId, "u14-boys");
  assert.equal(dataset.matches[1]?.postponed, true);
});

test("an unreadable row costs its own row, not the whole completed season", () => {
  const csv = [
    "No.,Day & Date,Venue,Time,Category,Home,Score,Away,PP,Notes,Round,Shootout Score",
    '1,"Saturday,_07 Feb",CCAB,1900,SOCIAL,EAGLES,2 - 1,TORNADOS,,,1,',
    // An en dash instead of a hyphen: the likeliest way to mistype a score.
    '2,"Saturday,_07 Feb",CCAB,2000,SOCIAL,ROVERS,3 – 1,FLICKERS,,,1,',
    '3,"Sunday,_08 Feb",CCAB,1000,SOCIAL,EAGLES,1 - 0,ROVERS,,Postponed,1,',
    '4,"Sunday,_08 Feb",CCAB,1100,SOCIAL,FLICKERS,2 - 0,TORNADOS,,,1,',
  ].join("\n");

  const { dataset, issues } = parseArchiveCsv(csv, first2026);
  assert.equal(dataset.matches.length, 2);
  assert.deepEqual(
    dataset.matches.map((match) => match.no),
    [1, 4],
  );
  assert.deepEqual(issues, [
    'row 3: malformed Score "3 – 1"',
    "row 4: Notes mark this fixture postponed but Score/PP does not",
  ]);
});

test("a tab that is no longer a fixture list still fails rather than reading empty", () => {
  assert.throws(() => parseArchiveCsv("Season archive\nnothing,here\n", first2026), /header row/);
});

test("a season with hand-kept teams reads the same once it is completed", () => {
  const csv = [
    "No.,Day & Date,Venue,Time,Category,Home,Score,Away,PP,Notes,Round,Shootout Score",
    '1,"Sunday,_02 Aug",CCAB,1500,PREMIER,ORA,2 - 1,THISISRI,,,1,',
    '2,"Sunday,_13 Dec",CCAB,1500,PREMIER,1ST,,4TH,,,2,',
    '3,"Sunday,_13 Dec",CCAB,1700,PREMIER,ORRA,1 - 0,THISISRI,,,2,',
  ].join("\n");

  const { dataset, issues } = parseArchiveCsv(csv, seasonOf("2026/2"));
  assert.equal(dataset.matches[0]?.homeId, "premier--ora");
  assert.equal(dataset.teams.length, 35);
  // An unnamed side is not a misspelt one, so only the latter is reported.
  assert.deepEqual(issues, ["unmatched team name: premier::ORRA"]);
});

test("a season with no hand-kept teams takes them, and its year, from its fixtures", () => {
  const csv = [
    "No.,Day & Date,Venue,Time,Category,Home,Score,Away,PP,Notes,Round,Shootout Score",
    '1,"Saturday,_06 Feb",CCAB,1900,SOCIAL,TEAM H.I.,2 - 2,TORNADOS,,,1,',
    '2,"Saturday,_05 Jun",CCAB,1900,SOCIAL,WINNER OF QF1,,2ND,,,SF1,',
  ].join("\n");

  const { dataset, issues } = parseArchiveCsv(csv, seasonOf("2027/1"));
  assert.deepEqual(issues, []);
  assert.equal(dataset.matches[0]?.date, "2027-02-06");
  assert.deepEqual(
    dataset.teams.map((team) => team.id),
    ["social--team-h-i", "social--tornados"],
  );
  assert.equal(teamResolverFor(seasonOf("2027/1"))("social", " Team H.I. "), "social--team-h-i");
});
