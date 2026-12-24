import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { LandingShell } from "@/components/site";
import { SEASON, activeLigas, matchesOf, teamsOf } from "@/data/league";
import { completedLigas } from "@/data/archive";
import { gameCountOf } from "@/data/competition";
import type { Liga } from "@/data/types";

export const Route = createFileRoute("/ligas")({
  head: () => ({
    meta: [
      { title: `All Ligas — ${SEASON.name}` },
      {
        name: "description",
        content:
          "Pick a liga to see its weekend schedule, scores and league table, played across Singapore.",
      },
      { property: "og:title", content: `All Ligas — ${SEASON.name}` },
      {
        property: "og:description",
        content: `Weekend schedules and standings across every ${SEASON.year} Hockey Liga.`,
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AllLigasPage,
});

function LigaCard({ liga, index }: { liga: Liga; index: number }) {
  const games = gameCountOf(matchesOf(liga.divisionId));
  const teams = teamsOf(liga.divisionId).length;

  return (
    <Link
      to="/liga/$slug"
      params={{ slug: liga.slug }}
      style={{ animationDelay: `${index * 55}ms` }}
      className="animate-rise surface group relative flex flex-col justify-between gap-6 p-5 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-foreground/45 hover:shadow-[0_1px_0_0_var(--color-hairline)] sm:p-6"
    >
      <div>
        <p className="label-eyebrow">{liga.group}</p>
        <h2 className="mt-2 text-xl sm:text-2xl">{liga.short}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{liga.name}</p>
      </div>

      <div className="flex items-end justify-between gap-4 border-t border-hairline pt-4">
        <dl className="meta-mono flex gap-5">
          <div>
            <dt className="opacity-70">Teams</dt>
            <dd className="mt-0.5 text-sm text-foreground tabular-nums">{teams}</dd>
          </div>
          <div>
            <dt className="opacity-70">Games</dt>
            <dd className="mt-0.5 text-sm text-foreground tabular-nums">
              {games.played}/{games.total}
            </dd>
          </div>
        </dl>
        <ArrowRight
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-foreground"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}

function AllLigasPage() {
  return (
    <LandingShell>
      <main className="mx-auto max-w-5xl px-5 py-14 sm:px-8 sm:py-20">
        <p className="label-eyebrow">{SEASON.name}</p>
        <h1 className="mt-3 max-w-xl text-3xl leading-tight sm:text-5xl">
          Which liga are you following?
        </h1>
        <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
          Pick a liga for its weekend schedule, scores and league table.
        </p>

        {activeLigas.length > 0 ? (
          <div className="mt-10 grid gap-4 sm:mt-14 sm:grid-cols-2">
            {activeLigas.map((liga, i) => (
              <LigaCard key={liga.slug} liga={liga} index={i} />
            ))}
          </div>
        ) : (
          <p className="surface mt-10 p-5 text-sm text-muted-foreground sm:mt-14 sm:p-6">
            {SEASON.year} fixtures aren&rsquo;t out yet. They&rsquo;ll appear here once
            they&rsquo;re published.
          </p>
        )}

        <section className="mt-14">
          <p className="label-eyebrow">Completed ligas</p>
          <div className="mt-4 grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2">
            {completedLigas.map((liga) => (
              <Link
                key={`${liga.season.slug}-${liga.slug}`}
                to="/liga/$slug"
                params={{ slug: liga.slug }}
                search={{ season: liga.season.slug }}
                className="group flex items-center justify-between gap-3 bg-card px-4 py-3 transition-colors hover:bg-secondary"
              >
                <span className="truncate text-sm text-muted-foreground transition-colors group-hover:text-foreground">
                  {liga.name}
                </span>
                <span className="meta-mono shrink-0">{liga.season.year}</span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </LandingShell>
  );
}
