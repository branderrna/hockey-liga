import type { DivisionId, Match } from "./types.ts";

export type Scoreline = { home: number; away: number };

export type FixtureParserConfig = {
  seasonYear: string;
  categoryToDivision: Record<string, DivisionId>;
  resolveTeamId?: (divisionId: DivisionId, name: string) => string | null;
  /**
   * What to do with a row whose Notes contradict its Score, the one source
   * conflict that cannot be read either way. The live refresh fails, so the
   * contradiction cannot reach the site unnoticed and the last good data
   * stands. The archive is read straight from the Sheet with no build in the
   * way, so nothing is there to fail: it skips the row and says so on the
   * page instead of taking five completed ligas down over one cell.
   */
  rowConflicts?: "fail" | "skip";
};

export type ParsedFixtures = {
  matches: Match[];
  unresolvedTeams: Set<string>;
  skippedRows: string[];
};

const MONTHS: Record<string, string> = {
  Jan: "01",
  Feb: "02",
  Mar: "03",
  Apr: "04",
  May: "05",
  Jun: "06",
  Jul: "07",
  Aug: "08",
  Sep: "09",
  Oct: "10",
  Nov: "11",
  Dec: "12",
};

/** Minimal RFC4180-ish CSV parser; quoted commas and newlines are supported. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const character = text[i];
    if (inQuotes) {
      if (character === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += character;
      }
    } else if (character === '"') {
      inQuotes = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (character === "\r") {
      // CRLF is handled by the LF branch; a bare CR is also a line break.
      if (text[i + 1] === "\n") continue;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function cleanCell(value: string | undefined): string {
  return (value ?? "").trim();
}

function isCalendarDate(value: string): boolean {
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(`${value}T`);
}

/** Handles the sheet's `Sunday,_02 Aug` export as well as normal text dates. */
export function parseDate(dayDate: string, seasonYear: string): string | null {
  const cleaned = dayDate
    .trim()
    .replace(/[_\u00a0]+/g, " ")
    .replace(/\s+/g, " ");
  const iso = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    const value = `${iso[1]!}-${iso[2]!.padStart(2, "0")}-${iso[3]!.padStart(2, "0")}`;
    return isCalendarDate(value) ? value : null;
  }

  const match = cleaned.match(/(\d{1,2})\s+([A-Za-z]{3,})/);
  if (!match) return null;
  const month = MONTHS[match[2]!.slice(0, 3)];
  if (!month) return null;
  const value = `${seasonYear}-${month}-${match[1]!.padStart(2, "0")}`;
  return isCalendarDate(value) ? value : null;
}

function parseTime(value: string): string {
  const digits = value.trim().replace(/\D/g, "").padStart(4, "0");
  return `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
}

export function parseScoreline(value: string): Scoreline | null {
  const match = value.match(/^\s*(\d+)\s*-\s*(\d+)\s*$/);
  if (!match) return null;
  return { home: Number(match[1]), away: Number(match[2]) };
}

const PLAY_IN_ROUND = "PLAY-IN";
const NUMERIC_ROUND = /^\d+$/;

export function parseRound(value: string): string | undefined {
  const compact = value.trim().replace(/\s+/g, " ");
  if (!compact) return undefined;

  if (/^\d+(?:\.0+)?$/.test(compact)) return String(Number(compact));
  if (/^PLAY[\s-]*IN$/i.test(compact)) return PLAY_IN_ROUND;

  const knockout = compact.match(/^(QF|SF)\s*(\d+)$/i);
  if (knockout) return `${knockout[1]!.toUpperCase()}${knockout[2]!}`;

  return compact
    .toUpperCase()
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s*-\s*/g, "-");
}

/**
 * A play-in row's note names the two seeds it decides between, e.g. "6th vs 7th".
 * Each seed may name the round it came out of — "6th of R1 vs 7th of R1" — to match
 * the bracket-source form ("Winner of SF1"). That qualifier is read and discarded:
 * the play-in reference pointing back here ("6th/7th play-in") names no round, so
 * pairings are matched on the seed numbers alone.
 */
const SEED_PAIR_NOTE =
  /^(\d+)(?:ST|ND|RD|TH)?(?:\s+OF\s+R\d+)?\s+VS?\.?\s+(\d+)(?:ST|ND|RD|TH)?(?:\s+OF\s+R\d+)?$/i;

/**
 * A note is one or more clauses separated by ". ", with the seed pairing first
 * (see docs/notes-grammar.md). The pairing has to survive an operational clause
 * being appended to it — "6th vs 8th. Time changed" is still the 6th-vs-8th game.
 */
const firstClause = (note: string) => note.split(/\.(?:\s|$)/, 1)[0]!.trim();
/** A knockout row's note names the play-in feeding it, e.g. "Winner of 6th/7th play-in". */
const PLAY_IN_REFERENCE = /(\d+)(?:ST|ND|RD|TH)?\s*\/\s*(\d+)(?:ST|ND|RD|TH)?\s+PLAY[\s-]*IN/gi;

const seedPairKey = (first: string, second: string) =>
  [Number(first), Number(second)].sort((a, b) => a - b).join("/");

/**
 * The sheet files a play-in under the numeric round it was played in, with
 * only its note ("6th vs 7th") and the later knockout notes ("3rd vs Winner
 * of 6th/7th play-in") saying what it was. Rows referenced that way become
 * PLAY-IN rounds, so they stay out of the round's table and join the bracket.
 */
function resolvePlayInRounds(matches: Match[]): void {
  const referenced = new Map<DivisionId, Set<string>>();
  for (const match of matches) {
    if (!match.note || !match.round || NUMERIC_ROUND.test(match.round)) continue;
    for (const reference of match.note.matchAll(PLAY_IN_REFERENCE)) {
      const pairs = referenced.get(match.divisionId) ?? new Set<string>();
      pairs.add(seedPairKey(reference[1]!, reference[2]!));
      referenced.set(match.divisionId, pairs);
    }
  }

  for (const match of matches) {
    const pairs = referenced.get(match.divisionId);
    if (!pairs || !match.note || !match.round || !NUMERIC_ROUND.test(match.round)) continue;
    const seeds = firstClause(match.note).match(SEED_PAIR_NOTE);
    if (seeds && pairs.has(seedPairKey(seeds[1]!, seeds[2]!))) match.round = PLAY_IN_ROUND;
  }
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * A side the sheet has not named yet: "1ST", "Winner of QF1", "TBD". It has no
 * team behind it, so it must not become one in a table or a team picker.
 */
export function isPlaceholderName(name: string): boolean {
  return /^(?:\d+(?:ST|ND|RD|TH)\b|TB[ACD]\b|(?:QF|SF)\s*\d)|\b(?:WINNERS?|LOSERS?)\b/i.test(
    name.trim(),
  );
}

/**
 * Why a tab that produced no fixtures should not be published, or null when an
 * empty season is the truth. A new season's tab is created before its fixtures
 * are out, so empty is allowed; losing fixtures the site already had, or being
 * unable to read any of the rows that are there, is a broken tab.
 */
export function emptyTabProblem(
  parsed: Pick<ParsedFixtures, "matches" | "skippedRows">,
  previousCount: number,
): string | null {
  if (parsed.matches.length > 0) return null;
  if (parsed.skippedRows.length > 0) {
    return `none of its ${parsed.skippedRows.length} row(s) could be read as a fixture`;
  }
  if (previousCount > 0) return `it had ${previousCount} fixtures and now has none`;
  return null;
}

function makeFixtureId(
  date: string,
  time: string,
  venue: string,
  homeName: string,
  awayName: string,
): string {
  return `m-${date}-${time.replace(":", "")}-${slugify(venue)}-${slugify(homeName)}-${slugify(awayName)}`;
}

export function parseFixtureRows(rows: string[][], config: FixtureParserConfig): ParsedFixtures {
  const headerIdx = rows.findIndex((row) => {
    const header = row.map((cell) => cell.trim());
    return header.includes("Home") && header.includes("Score") && header.includes("Away");
  });
  if (headerIdx === -1) {
    throw new Error('Could not find header row (expected "Home", "Score", "Away" columns)');
  }

  const header = rows[headerIdx]!.map((cell) => cell.trim());
  const column = (name: string) => header.indexOf(name);
  const idx = {
    no: column("No."),
    dayDate: column("Day & Date"),
    venue: column("Venue"),
    time: column("Time"),
    category: column("Category"),
    home: column("Home"),
    score: column("Score"),
    away: column("Away"),
    notes: column("Notes"),
    round: column("Round"),
    shootoutScore: column("Shootout Score"),
    pp: column("PP"),
  };

  const required = ["no", "dayDate", "venue", "time", "category", "home", "score", "away"] as const;
  for (const key of required) {
    if (idx[key] === -1) throw new Error(`Could not find expected column "${key}" in sheet header`);
  }

  const valueAt = (row: string[], index: number) => (index === -1 ? "" : cleanCell(row[index]));
  const matches: Match[] = [];
  const unresolvedTeams = new Set<string>();
  const skippedRows: string[] = [];

  for (let rowIndex = headerIdx + 1; rowIndex < rows.length; rowIndex++) {
    const row = rows[rowIndex] ?? [];
    if (row.every((cell) => !cleanCell(cell))) continue;
    const sheetRow = rowIndex + 1;

    const categoryRaw = valueAt(row, idx.category).toUpperCase();
    // The source tabs contain a repeated header row lower down in the sheet.
    if (categoryRaw === "CATEGORY") continue;
    // A new tab arrives with its game numbers and pitches filled in and no
    // games: nothing has been scheduled on such a row, so it is not a bad one.
    if (!categoryRaw && !valueAt(row, idx.home) && !valueAt(row, idx.away)) continue;
    const divisionId = config.categoryToDivision[categoryRaw];
    if (!divisionId) {
      skippedRows.push(`row ${sheetRow}: unrecognized Category "${valueAt(row, idx.category)}"`);
      continue;
    }

    const homeName = valueAt(row, idx.home);
    const awayName = valueAt(row, idx.away);
    if (!homeName || !awayName) {
      skippedRows.push(`row ${sheetRow}: missing Home or Away team name`);
      continue;
    }

    const date = parseDate(valueAt(row, idx.dayDate), config.seasonYear);
    if (!date) {
      skippedRows.push(`row ${sheetRow}: unparseable Day & Date "${valueAt(row, idx.dayDate)}"`);
      continue;
    }

    const no = Number(valueAt(row, idx.no));
    if (!Number.isInteger(no) || no <= 0) {
      skippedRows.push(`row ${sheetRow}: unparseable game number "${valueAt(row, idx.no)}"`);
      continue;
    }

    const scoreRaw = valueAt(row, idx.score);
    const ppRaw = valueAt(row, idx.pp).toUpperCase();
    const note = valueAt(row, idx.notes);
    const postponed = /PP/i.test(scoreRaw) || ppRaw === "PP";
    if (note && /\bpostpon(?:ed|ement)\b/i.test(note) && !postponed) {
      const conflict = `row ${sheetRow}: Notes mark this fixture postponed but Score/PP does not`;
      if (config.rowConflicts !== "skip") throw new Error(conflict);
      skippedRows.push(conflict);
      continue;
    }
    const score = postponed ? null : parseScoreline(scoreRaw);
    if (scoreRaw && !postponed && !score) {
      skippedRows.push(`row ${sheetRow}: malformed Score "${scoreRaw}"`);
      continue;
    }

    const shootoutRaw = valueAt(row, idx.shootoutScore);
    const shootout = shootoutRaw ? parseScoreline(shootoutRaw) : null;
    if (shootoutRaw && !shootout) {
      skippedRows.push(`row ${sheetRow}: malformed Shootout Score "${shootoutRaw}"`);
      continue;
    }

    const time = parseTime(valueAt(row, idx.time) || "0000");
    const venue = valueAt(row, idx.venue);
    const resolve = (name: string) => {
      if (isPlaceholderName(name)) return null;
      const id = config.resolveTeamId?.(divisionId, name) ?? null;
      if (!id) unresolvedTeams.add(`${divisionId}::${name}`);
      return id;
    };
    const homeId = resolve(homeName);
    const awayId = resolve(awayName);

    const match: Match = {
      id: makeFixtureId(date, time, venue, homeName, awayName),
      no,
      divisionId,
      date,
      time,
      venue,
      homeId,
      awayId,
      homeName,
      awayName,
      homeGoals: score?.home ?? null,
      awayGoals: score?.away ?? null,
      postponed,
      note: note || null,
    };

    const round = parseRound(valueAt(row, idx.round));
    if (round) match.round = round;
    if (shootout) {
      match.shootoutHomeGoals = shootout.home;
      match.shootoutAwayGoals = shootout.away;
    }
    matches.push(match);
  }

  resolvePlayInRounds(matches);
  return { matches, unresolvedTeams, skippedRows };
}
