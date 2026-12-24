import type { DivisionId, Liga, Match, Season, Team } from "./types";
import * as generated from "./matches.generated.ts";

export type { DivisionId };

const season = (config: Omit<Season, "slug" | "year">): Season => ({
  ...config,
  slug: config.label.replace("/", "-"),
  year: config.label.split("/")[0]!,
});

/*
 * Every season the site knows, oldest first. HELPER!B1 names the live one, the
 * seasons before it are the completed ones, and the ones after it wait unused.
 * So a season goes live by a HELPER edit alone once it is listed here, and the
 * season it replaces moves to the completed ligas rather than off the site.
 *
 * `start` and `end` are load-bearing: the sheet writes dates without a year, so
 * the season's year is stamped onto them, and the validator rejects a fixture
 * outside the window.
 *
 * `ligas` is only read once a season is completed, because the menus list a
 * completed season's ligas without fetching its tab. While a season is live its
 * ligas come from its own fixtures, so a new one can be listed before anyone
 * knows what it will run. The validator insists on it before the next season
 * can take over.
 */
export const seasons: Season[] = [
  season({
    label: "2026/1",
    gid: "896089478",
    start: "2026-02-07",
    end: "2026-07-04",
    ligas: ["super", "veterans", "social", "u14-boys", "u14-girls"],
  }),
  season({
    label: "2026/2",
    gid: "9556364",
    start: "2026-08-02",
    end: "2026-12-31",
    ligas: ["women", "premier", "u21-girls", "u21-boys"],
  }),
  season({
    label: "2027/1",
    gid: "121114061",
    start: "2027-01-01",
    end: "2027-07-31",
    ligas: [],
  }),
];

/*
 * Read off the namespace with a fallback, not as a named import, because
 * scripts/refresh-fixtures.ts imports this module in order to WRITE that file.
 * A named import wedges the generator whenever the export it produces is not
 * there yet — resolving a merge conflict by taking the other side's generated
 * file is enough to do it — leaving no way to regenerate.
 */
const liveLabel = (generated as { seasonLabel?: string }).seasonLabel;
const liveSeason = seasons.find((item) => item.label === liveLabel) ?? seasons[seasons.length - 1]!;

/** The live season. `name` is its title on the site: the year alone. */
export const SEASON = { ...liveSeason, name: `Hockey Liga ${liveSeason.year}` };

/** Seasons before the live one, most recent first. */
export const completedSeasons = seasons.slice(0, seasons.indexOf(liveSeason)).reverse();

const catalogue: Omit<Liga, "divisionId">[] = [
  { slug: "women", name: "Women's Hockey Liga", short: "Women's", group: "Open" },
  { slug: "premier", name: "Premier Hockey Liga", short: "Premier", group: "Open" },
  { slug: "super", name: "Super Hockey Liga", short: "Super", group: "Open" },
  { slug: "veterans", name: "Veterans Hockey Liga", short: "Veterans", group: "Open" },
  { slug: "social", name: "Social Hockey Liga", short: "Social", group: "Open" },
  { slug: "u21-girls", name: "Youth Hockey Liga — U21 Girls", short: "U21 Girls", group: "Youth" },
  { slug: "u21-boys", name: "Youth Hockey Liga — U21 Boys", short: "U21 Boys", group: "Youth" },
  { slug: "u14-boys", name: "Youth Hockey Liga — U14 Boys", short: "U14 Boys", group: "Youth" },
  { slug: "u14-girls", name: "Youth Hockey Liga — U14 Girls", short: "U14 Girls", group: "Youth" },
];

/** Every liga the site can show, in menu order, whichever season runs it. */
export const ligas: Liga[] = catalogue.map((liga) => ({ ...liga, divisionId: liga.slug }));

/** The sheet's Category column, uppercased. */
export const CATEGORY_TO_DIVISION: Record<string, DivisionId> = {
  WOMEN: "women",
  PREMIER: "premier",
  SUPER: "super",
  VETERANS: "veterans",
  SOCIAL: "social",
  "U21 GIRLS": "u21-girls",
  "U21 BOYS": "u21-boys",
  "U14 BOYS": "u14-boys",
  "U14 GIRLS": "u14-girls",
};

/*
 * Hand-kept teams, by season. Optional: a season without a list takes its teams
 * from the names in its fixtures, which is what lets a new one go live before
 * anybody has written its teams down. A list is still worth adding once the
 * fixtures are out, because it is what catches a misspelt name — without one, a
 * misspelling reads as another team.
 */
const teams2026_2: Team[] = [
  {
    id: "women--lion-city-hockey-club",
    divisionId: "women",
    name: "LION CITY HOCKEY CLUB",
    shirt: "PINK / LIGHT BLUE",
    shorts: "BLACK",
    socks: "BLACK / WHITE & BLUE STRIPES",
    unavailable: "25-26 July, 1-2, 8-9 August, 12-13, 19 September 2026",
  },
  {
    id: "women--tornados",
    divisionId: "women",
    name: "TORNADOS",
    shirt: "MAROON / WHITE",
    shorts: "BLUE",
    socks: "MAROON",
    unavailable: null,
  },
  {
    id: "women--singapore-polytechnic",
    divisionId: "women",
    name: "SINGAPORE POLYTECHNIC",
    shirt: "BLACK / YELLOW",
    shorts: "BLACK",
    socks: "BLACK / RED",
    unavailable: "8-30 August (Examinations + stand down)",
  },
  {
    id: "women--scc",
    divisionId: "women",
    name: "SCC",
    shirt: null,
    shorts: null,
    socks: null,
    unavailable: null,
  },
  {
    id: "women--jansenites",
    divisionId: "women",
    name: "JANSENITES",
    shirt: "GREEN / BLACK",
    shorts: "BLACK",
    socks: "BLACK / RED",
    unavailable: null,
  },
  {
    id: "women--oldham",
    divisionId: "women",
    name: "OLDHAM",
    shirt: null,
    shorts: null,
    socks: null,
    unavailable: null,
  },
  {
    id: "women--sn-alumni",
    divisionId: "women",
    name: "SN ALUMNI",
    shirt: "DARK BLUE / WHITE",
    shorts: "BLACK",
    socks: "BLACK",
    unavailable:
      "special request to have Lion City Hockey and/or Tornados games to be immediately before/after SN Alumni games",
  },
  {
    id: "women--theresian-fielders",
    divisionId: "women",
    name: "THERESIAN FIELDERS",
    shirt: "YELLOW / DARK NAVY BLUE",
    shorts: "BLACK",
    socks: "YELLOW / DARK NAVY BLUE",
    unavailable: null,
  },
  {
    id: "women--sg-masters",
    divisionId: "women",
    name: "SG MASTERS",
    shirt: "RED / WHITE",
    shorts: "BLACK",
    socks: "RED / BLACK",
    unavailable: null,
  },
  {
    id: "women--team-h-i",
    divisionId: "women",
    name: "TEAM H.I.",
    shirt: "BLUE / WHITE",
    shorts: "BLACK",
    socks: "RED / BLACK",
    unavailable:
      "4th-5th, 11th-12th, 18th, 25th July, 1st, 8th-9th, Aug, 10th, 25th Oct, 7th-8th, 14th, 28th Nov",
  },
  {
    id: "women--ora",
    divisionId: "women",
    name: "ORA",
    shirt: "WHITE / BLACK",
    shorts: "BLACK",
    socks: "WHITE / BLACK",
    unavailable:
      "Avoid 28 Sep \u2013 3 Oct, 12 \u2013 18 Oct, and November if possible due to University examinations.",
  },
  {
    id: "women--hollandse",
    divisionId: "women",
    name: "HOLLANDSE",
    shirt: "ORANGE / NAVY",
    shorts: "NAVY",
    socks: "ORANGE",
    unavailable: "8 & 9 AUG, 10 & 11 OKT, 7 & 8 NOV",
  },
  {
    id: "women--silversticks-senoritas",
    divisionId: "women",
    name: "SILVERSTICKS SENORITAS",
    shirt: "WHITE",
    shorts: "BLACK",
    socks: "BLACK",
    unavailable: null,
  },
  {
    id: "women--hypernovas",
    divisionId: "women",
    name: "HYPERNOVAS",
    shirt: "BLACK / PINK",
    shorts: "BLACK",
    socks: "BLACK / RED",
    unavailable: null,
  },
  {
    id: "women--crescent",
    divisionId: "women",
    name: "CRESCENT",
    shirt: "YELLOW / BLUE",
    shorts: "BLACK / BLUE",
    socks: "YELLOW / BLACK",
    unavailable:
      "4 - 26 July, 8 - 9 Aug, 5 Sep - 13 Sep (Sept School Hols), 3 - 4 Oct, 24 Oct - 25 Oct, 7 - 8 Nov",
  },
  {
    id: "premier--ora",
    divisionId: "premier",
    name: "ORA",
    shirt: null,
    shorts: null,
    socks: null,
    unavailable: null,
  },
  {
    id: "premier--thisisri",
    divisionId: "premier",
    name: "THISISRI",
    shirt: null,
    shorts: null,
    socks: null,
    unavailable: null,
  },
  {
    id: "premier--tornados",
    divisionId: "premier",
    name: "TORNADOS",
    shirt: null,
    shorts: null,
    socks: null,
    unavailable: null,
  },
  {
    id: "premier--hollandse",
    divisionId: "premier",
    name: "HOLLANDSE",
    shirt: null,
    shorts: null,
    socks: null,
    unavailable: null,
  },
  {
    id: "premier--singapore-khalsa-association",
    divisionId: "premier",
    name: "SINGAPORE KHALSA ASSOCIATION",
    shirt: "YELLOW / BLUE",
    shorts: "BLACK",
    socks: "BLACK / BLUE",
    unavailable: "8th - 9th, 15th - 16th, 22nd - 23rd Aug, 7th-8th, 21st Nov",
  },
  {
    id: "premier--balestier-lions",
    divisionId: "premier",
    name: "BALESTIER LIONS",
    shirt: "PURPLE / ORANGE",
    shorts: "BLACK",
    socks: "WHITE / BLACK",
    unavailable: null,
  },
  {
    id: "premier--team-h-i",
    divisionId: "premier",
    name: "TEAM H.I.",
    shirt: null,
    shorts: null,
    socks: null,
    unavailable: null,
  },
  {
    id: "premier--jansenites",
    divisionId: "premier",
    name: "JANSENITES",
    shirt: "GREEN / BLACK",
    shorts: "BLACK",
    socks: "BLACK / RED",
    unavailable: null,
  },
  {
    id: "premier--sg-masters",
    divisionId: "premier",
    name: "SG MASTERS",
    shirt: null,
    shorts: null,
    socks: null,
    unavailable: "Have the games played after the World Cup",
  },
  {
    id: "u21-girls--republic-polytechnic",
    divisionId: "u21-girls",
    name: "REPUBLIC POLYTECHNIC",
    shirt: "GREEN / BLACK / PINK",
    shorts: "BLACK",
    socks: "BLACK",
    unavailable: "14 August 2026 \u2013 30 August 2026",
  },
  {
    id: "u21-girls--aha-dc",
    divisionId: "u21-girls",
    name: "AHA DC",
    shirt: null,
    shorts: null,
    socks: null,
    unavailable: null,
  },
  {
    id: "u21-girls--scc",
    divisionId: "u21-girls",
    name: "SCC",
    shirt: null,
    shorts: null,
    socks: null,
    unavailable: null,
  },
  {
    id: "u21-girls--ejc-tannibellies",
    divisionId: "u21-girls",
    name: "EJC TANNIBELLIES",
    shirt: "BLUE / WHITE",
    shorts: "BLACK",
    socks: "BLUE / WHITE",
    unavailable: "25th Aug - 5th Oct",
  },
  {
    id: "u21-girls--crescent-fire-horse",
    divisionId: "u21-girls",
    name: "CRESCENT FIRE HORSE",
    shirt: null,
    shorts: null,
    socks: null,
    unavailable: null,
  },
  {
    id: "u21-girls--uwcsea-dover",
    divisionId: "u21-girls",
    name: "UWCSEA DOVER",
    shirt: "BLUE / WHITE",
    shorts: "BLUE / WHITE",
    socks: null,
    unavailable: "1 July to 16 Aug 2026",
  },
  {
    id: "u21-girls--jansenites",
    divisionId: "u21-girls",
    name: "JANSENITES",
    shirt: "BLUE / WHITE",
    shorts: "BLACK",
    socks: "BLUE / BLACK",
    unavailable: null,
  },
  {
    id: "u21-boys--ora",
    divisionId: "u21-boys",
    name: "ORA",
    shirt: null,
    shorts: null,
    socks: null,
    unavailable: "1st Sept - 18th Oct, 21st Nov, 28th-29th Nov, Dec",
  },
  {
    id: "u21-boys--singapore-polytechnic",
    divisionId: "u21-boys",
    name: "SINGAPORE POLYTECHNIC",
    shirt: "BLACK / YELLOW",
    shorts: "BLACK",
    socks: "BLACK / WHITE",
    unavailable: "8-30 August (Exams)",
  },
  {
    id: "u21-boys--lch-young-boys",
    divisionId: "u21-boys",
    name: "LCH YOUNG BOYS",
    shirt: "PINK / LIGHT BLUE",
    shorts: "BLACK",
    socks: "BLACK / WHITE",
    unavailable: "25-26 July, 1-2, 8-9 August, 12-13, 19 September 2026",
  },
  {
    id: "u21-boys--republic-polytechnic",
    divisionId: "u21-boys",
    name: "REPUBLIC POLYTECHNIC",
    shirt: "GREEN / BLACK / BLUE",
    shorts: "BLACK",
    socks: "BLACK",
    unavailable: "14 August 2026 \u2013 30 August 2026",
  },
];

const rosters: Record<string, Team[]> = { "2026/2": teams2026_2 };

const teamSlug = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** How a season's fixtures turn a team name into an id; null if unrecognised. */
export function teamResolverFor(
  forSeason: Season,
): (divisionId: DivisionId, name: string) => string | null {
  const roster = rosters[forSeason.label];
  if (!roster) return (divisionId, name) => `${divisionId}--${teamSlug(name)}`;
  const key = (divisionId: DivisionId, name: string) =>
    `${divisionId}::${name.trim().toUpperCase()}`;
  const ids = new Map(roster.map((team) => [key(team.divisionId, team.name), team.id]));
  return (divisionId, name) => ids.get(key(divisionId, name)) ?? null;
}

/** A season's teams: its hand-kept list, or else every side in its fixtures. */
export function teamsIn(forSeason: Season, fixtures: Match[]): Team[] {
  const roster = rosters[forSeason.label];
  if (roster) return roster;
  const found = new Map<string, Team>();
  for (const match of fixtures) {
    for (const [id, name] of [
      [match.homeId, match.homeName],
      [match.awayId, match.awayName],
    ] as const) {
      if (!id || found.has(id)) continue;
      found.set(id, {
        id,
        divisionId: match.divisionId,
        name,
        shirt: null,
        shorts: null,
        socks: null,
        unavailable: null,
      });
    }
  }
  return [...found.values()];
}

export const { matches } = generated;

export const teams = teamsIn(SEASON, matches);

/**
 * The ligas being played: those the live season has fixtures for. Empty between
 * a season being switched on and its fixtures coming out.
 */
export const activeLigas = ligas.filter((liga) =>
  matches.some((match) => match.divisionId === liga.divisionId),
);

/** When the fixtures last changed. Re-exported so views read data from here. */
export const { fixturesUpdatedAt } = generated;

export const teamsOf = (divisionId: DivisionId) => teams.filter((t) => t.divisionId === divisionId);

export const matchesOf = (divisionId: DivisionId) =>
  matches
    .filter((m) => m.divisionId === divisionId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

const isPlayed = (m: Match) => m.homeGoals !== null && m.awayGoals !== null && !m.postponed;

const playedOf = (divisionId: DivisionId) => matchesOf(divisionId).filter(isPlayed);

export type Standing = {
  team: Team;
  gp: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
  form: ("W" | "D" | "L")[];
};

export function standings(divisionId: DivisionId): Standing[] {
  const map = new Map<string, Standing>();
  for (const t of teamsOf(divisionId)) {
    map.set(t.id, { team: t, gp: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0, form: [] });
  }
  for (const m of playedOf(divisionId)) {
    const h = m.homeId ? map.get(m.homeId) : null;
    const a = m.awayId ? map.get(m.awayId) : null;
    if (!h || !a) continue;
    const hg = m.homeGoals!;
    const ag = m.awayGoals!;
    h.gp++;
    a.gp++;
    h.gf += hg;
    h.ga += ag;
    a.gf += ag;
    a.ga += hg;
    if (hg === ag) {
      h.d++;
      a.d++;
      h.pts++;
      a.pts++;
      h.form.push("D");
      a.form.push("D");
    } else if (hg > ag) {
      h.w++;
      h.pts += 3;
      a.l++;
      h.form.push("W");
      a.form.push("L");
    } else {
      a.w++;
      a.pts += 3;
      h.l++;
      a.form.push("W");
      h.form.push("L");
    }
  }
  return [...map.values()]
    .map((s) => ({ ...s, gd: s.gf - s.ga, form: s.form.slice(-5) }))
    .sort(
      (x, y) =>
        y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || x.team.name.localeCompare(y.team.name),
    );
}
