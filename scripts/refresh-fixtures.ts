// Fetches the league's public Google Sheet (the live season tab named by HELPER)
// and regenerates src/data/matches.generated.ts. Run by
// .github/workflows/refresh-fixtures.yml, or manually: node scripts/refresh-fixtures.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  CATEGORY_TO_DIVISION,
  SEASON,
  matches as previousMatches,
  seasons,
  teamResolverFor,
} from "../src/data/league.ts";
import { emptyTabProblem, parseCsv, parseFixtureRows } from "../src/data/fixture-parser.ts";
import type { Season } from "../src/data/types.ts";

const SHEET_ID = "1xD2Yc5dJAlNe82Zps3b3bpT23XGXDl5hlOkGDum3vDA";

/*
 * The one gid that stays in the code. The HELPER tab is never renamed or
 * recreated, so its gid outlives every season; the live season's own name and
 * gid are read out of it. A season rollover is then two cells in the sheet
 * rather than an edit here — see docs/fixtures-refresh.md.
 */
const HELPER_GID = "932175786";

const csvUrl = (gid: string) =>
  `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${gid}`;

async function fetchCsv(gid: string, what: string): Promise<string> {
  const res = await fetch(csvUrl(gid));
  if (!res.ok) throw new Error(`Failed to fetch ${what}: ${res.status} ${res.statusText}`);
  return res.text();
}

/**
 * Reads the live season from HELPER row 1: a label in A1, the season name in
 * B1, and that tab's gid in C1. The name is the tab's name and the site's
 * season label; the gid is what actually gets fetched, because a tab renamed
 * mid-season keeps its gid while a duplicated tab silently gets a new one.
 *
 * The season has to be one league.ts lists, because its dates come from there.
 * Failing here leaves the site on the season it already has.
 */
async function fetchSeasonSource(): Promise<{ season: Season; gid: string }> {
  const [row] = parseCsv(await fetchCsv(HELPER_GID, "the HELPER tab"));
  const label = row?.[1]?.trim() ?? "";
  const gid = row?.[2]?.trim() ?? "";
  if (!label) throw new Error("HELPER!B1 is empty: it must name the live season's tab");
  if (!/^[0-9]+$/.test(gid))
    throw new Error(`HELPER!C1 must be that tab's numeric gid, got "${gid}"`);

  const season = seasons.find((item) => item.label === label);
  if (!season) {
    throw new Error(`HELPER!B1 names "${label}", which src/data/league.ts does not list`);
  }
  // Two cells are easy to half-update, and the mix would publish one season's
  // fixtures under another's name.
  const owner = seasons.find((item) => item.gid === gid);
  if (owner && owner !== season) {
    throw new Error(`HELPER!B1 names "${label}" but C1 is the gid of "${owner.label}"`);
  }
  return { season, gid };
}

async function main() {
  const { season, gid } = await fetchSeasonSource();
  console.log(`Live season: ${season.label} (gid ${gid})`);
  const rows = parseCsv(await fetchCsv(gid, `the "${season.label}" tab`));

  const { matches, unresolvedTeams, skippedRows } = parseFixtureRows(rows, {
    seasonYear: season.year,
    categoryToDivision: CATEGORY_TO_DIVISION,
    resolveTeamId: teamResolverFor(season),
  });

  matches.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  if (unresolvedTeams.size > 0) {
    console.warn(
      `Warning: ${unresolvedTeams.size} team name(s) in the sheet did not match a known team (kept as text-only, no team link):\n  ` +
        [...unresolvedTeams].join("\n  "),
    );
  }

  if (skippedRows.length > 0) {
    console.warn(
      `Warning: ${skippedRows.length} row(s) in the sheet were skipped entirely (not included as a fixture):\n  ` +
        skippedRows.join("\n  "),
    );
  }

  const problem = emptyTabProblem(
    { matches, skippedRows },
    season.label === SEASON.label ? previousMatches.length : 0,
  );
  if (problem) throw new Error(`Not publishing the "${season.label}" tab: ${problem}`);
  if (matches.length === 0) console.log(`"${season.label}" has no fixtures yet`);

  const outPath = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "../src/data/matches.generated.ts",
  );

  const body = JSON.stringify(matches, null, 2);
  const previous = existsSync(outPath) ? readFileSync(outPath, "utf8") : "";

  // The stamp is carried forward whenever the fixtures themselves have not
  // moved, so a run that finds nothing new leaves this file byte-identical and
  // refresh-fixtures.yml's `git diff --quiet` check still short-circuits before
  // committing. A stamp that advanced on every run would commit and redeploy
  // the site every few minutes with no data change behind it.
  const unchanged =
    previous.includes(`export const matches: Match[] = ${body};`) &&
    previous.includes(`export const seasonLabel = "${season.label}";`);
  const updatedAt =
    (unchanged ? previous.match(/^export const fixturesUpdatedAt = "([^"]+)";$/m)?.[1] : null) ??
    new Date().toISOString();

  const out = `// AUTO-GENERATED by scripts/refresh-fixtures.ts — do not edit by hand.
// Regenerated from the league Google Sheet. See .github/workflows/refresh-fixtures.yml
import type { Match } from "./types.ts";

// When the fixtures below last CHANGED — not when the sheet was last checked.
// See the stamp logic in scripts/refresh-fixtures.ts for why the distinction
// matters.
export const fixturesUpdatedAt = "${updatedAt}";

// The live season, from HELPER!B1. Generated rather than hand-kept so the label
// on the site follows the sheet through a rollover without a code change.
// @public because league.ts reads it off the module namespace rather than as a
// named import, which knip cannot follow. See the comment on liveLabel there.
/** @public */
export const seasonLabel = "${season.label}";

export const matches: Match[] = ${body};
`;

  writeFileSync(outPath, out);
  console.log(`Wrote ${matches.length} matches (${season.label}) to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
