import { completedSeasons, ligas } from "./league.ts";
import type { Liga, Season } from "./types.ts";

export type CompletedLiga = Liga & { season: Season };

/**
 * Every completed liga, most recent season first. This is display metadata
 * only; fixtures and teams are read from the season's own Google Sheet tab on
 * the server when one is opened.
 */
export const completedLigas: CompletedLiga[] = completedSeasons.flatMap((season) =>
  ligas
    .filter((liga) => season.ligas.includes(liga.divisionId))
    .map((liga) => ({ ...liga, season })),
);

/** The liga as a given completed season ran it, or its most recent running. */
export const completedLiga = (slug: string, seasonSlug?: string) =>
  completedLigas.find(
    (liga) => liga.slug === slug && (!seasonSlug || liga.season.slug === seasonSlug),
  );
