import { createServerFn } from "@tanstack/react-start";
import { parseArchiveCsv } from "./archive-parser.ts";
import { completedSeasons } from "./league.ts";
import type { ArchiveParse } from "./archive-parser.ts";
import type { Season } from "./types.ts";

const SHEET_ID = "1xD2Yc5dJAlNe82Zps3b3bpT23XGXDl5hlOkGDum3vDA";

const cachedDatasets = new Map<string, Promise<ArchiveParse>>();

async function fetchArchiveDataset(season: Season): Promise<ArchiveParse> {
  const response = await fetch(
    `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${season.gid}`,
    { headers: { accept: "text/csv" } },
  );
  if (!response.ok) {
    throw new Error(
      `Failed to load completed liga data: ${response.status} ${response.statusText}`,
    );
  }
  return parseArchiveCsv(await response.text(), season);
}

/**
 * Loads a completed season on the server only. The browser receives the parsed
 * dataset through the route loader, but the Sheet URL and parsing work never
 * become a client-side data source or checked-in fixture snapshot. The season
 * arrives from the browser, so it only ever picks from the completed ones.
 */
export const getArchivedDataset = createServerFn({ method: "GET" })
  .validator((seasonSlug: string) => seasonSlug)
  .handler(async ({ data: seasonSlug }) => {
    const season = completedSeasons.find((item) => item.slug === seasonSlug);
    if (!season) throw new Error("Unknown completed season");

    let dataset = cachedDatasets.get(season.slug);
    if (!dataset) {
      dataset = fetchArchiveDataset(season).catch((error) => {
        cachedDatasets.delete(season.slug);
        throw error;
      });
      cachedDatasets.set(season.slug, dataset);
    }
    return dataset;
  });
