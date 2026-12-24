import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/site";
import { CompetitionPage, type CompetitionView } from "@/components/competition-page";
import { InlineSelect } from "@/components/my-team-picker";
import { getArchivedDataset } from "@/data/archive-loader";
import { completedLiga, type CompletedLiga } from "@/data/archive";
import { teamsOf as datasetTeamsOf, type CompetitionDataset } from "@/data/competition";
import { useMyTeam } from "@/lib/my-team";
import { SEASON, activeLigas, matches, teams, teamsOf } from "@/data/league";

const OPTIONAL_VIEWS: CompetitionView[] = ["table", "my-team"];

/**
 * The liga a URL means. The same liga can be running now and have been run
 * before, at the same path, so `?season=2026-1` picks a completed one and no
 * season means the live one.
 */
const liveLiga = (slug: string, season: string | undefined) =>
  !season || season === SEASON.slug ? activeLigas.find((liga) => liga.slug === slug) : undefined;

export const Route = createFileRoute("/liga/$slug")({
  // Schedule is the default view, so it stays out of the URL entirely.
  validateSearch: (search: {
    view?: unknown;
    team?: unknown;
    season?: unknown;
  }): {
    view?: CompetitionView;
    team?: string;
    season?: string | undefined;
  } => {
    const view = OPTIONAL_VIEWS.find((item) => item === search.view);
    const team = typeof search.team === "string" && search.team ? search.team : undefined;
    const season = typeof search.season === "string" && search.season ? search.season : undefined;
    return {
      ...(view ? { view } : {}),
      ...(team ? { team } : {}),
      ...(season ? { season } : {}),
    };
  },
  beforeLoad: ({ params, search }) => {
    if (liveLiga(params.slug, search.season)) return;
    const completed = completedLiga(params.slug, search.season);
    if (!completed) throw notFound();
    // A link from when this liga was live, or from before seasons were in the
    // URL: send it to the season it means, so it keeps meaning that one.
    if (!search.season) {
      throw redirect({
        to: "/liga/$slug",
        params,
        search: { ...search, season: completed.season.slug },
        replace: true,
      });
    }
  },
  loaderDeps: ({ search }) => ({ season: search.season }),
  loader: ({ params, deps }) => {
    if (liveLiga(params.slug, deps.season)) return null;
    const completed = completedLiga(params.slug, deps.season);
    return completed ? getArchivedDataset({ data: completed.season.slug }) : null;
  },
  head: ({ params, match }) => {
    const live = liveLiga(params.slug, match.search.season);
    const completed = live ? undefined : completedLiga(params.slug, match.search.season);
    const liga = live ?? completed;
    const seasonLabel = completed?.season.year ?? SEASON.year;
    const title = liga ? `${liga.name} — Hockey Liga ${seasonLabel}` : `Hockey Liga ${seasonLabel}`;
    const description = liga
      ? `Schedule, scores and league table for the ${liga.name} in the ${seasonLabel} Hockey Liga season.`
      : `Schedules and league tables for the ${seasonLabel} Hockey Liga season.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: LigaPage,
});

function LigaPage() {
  const { slug } = Route.useParams();
  const search = Route.useSearch();
  const archiveParse = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const { teamId: currentTeamId } = useMyTeam();
  const currentLiga = liveLiga(slug, search.season);
  const archiveLiga = currentLiga ? undefined : completedLiga(slug, search.season);

  if (archiveLiga) {
    const season = archiveLiga.season.slug;
    if (!archiveParse) return <ArchiveLoadError />;
    return (
      <ArchivedLigaPage
        key={season}
        dataset={archiveParse.dataset}
        issues={archiveParse.issues}
        teamId={search.team ?? null}
        {...(search.view ? { view: search.view } : {})}
        liga={archiveLiga}
        onTeamChange={(teamId) =>
          navigate({
            search: {
              season,
              ...(search.view ? { view: search.view } : {}),
              ...(teamId ? { team: teamId } : {}),
            },
            replace: true,
          })
        }
        onViewChange={(next) =>
          navigate({
            search: {
              season,
              ...(next === "schedule" ? {} : { view: next }),
              ...(search.team ? { team: search.team } : {}),
            },
            replace: true,
          })
        }
      />
    );
  }

  if (!currentLiga) return null;
  const myTeam =
    currentTeamId && teamsOf(currentLiga.divisionId).some((team) => team.id === currentTeamId)
      ? currentTeamId
      : null;

  return (
    <CompetitionPage
      seasonLabel={`Season ${SEASON.year}`}
      liga={currentLiga}
      dataset={{ teams, matches }}
      teamId={myTeam}
      {...(search.view ? { view: search.view } : {})}
      onViewChange={(next) =>
        navigate({ search: next === "schedule" ? {} : { view: next }, replace: true })
      }
    />
  );
}

function ArchivedLigaPage({
  dataset,
  issues,
  teamId,
  view,
  liga,
  onTeamChange,
  onViewChange,
}: {
  dataset: CompetitionDataset;
  issues: string[];
  teamId: string | null;
  view?: CompetitionView;
  liga: CompletedLiga;
  onTeamChange: (teamId: string) => void;
  onViewChange: (view: CompetitionView) => void;
}) {
  const archiveTeams = datasetTeamsOf(dataset, liga.divisionId);
  const selectedTeamId = archiveTeams.some((team) => team.id === teamId) ? teamId : null;

  return (
    <CompetitionPage
      seasonLabel={`Season ${liga.season.year}`}
      liga={liga}
      dataset={dataset}
      sourceIssues={issues}
      teamId={selectedTeamId}
      {...(view ? { view } : {})}
      onViewChange={onViewChange}
      teamPicker={
        <div className="meta-mono leading-snug">
          View as{" "}
          <InlineSelect
            variant="quiet"
            placeholder="select team"
            value={selectedTeamId}
            options={archiveTeams.map((team) => ({ value: team.id, label: team.name }))}
            onChange={onTeamChange}
          />
        </div>
      }
    />
  );
}

function ArchiveLoadError() {
  return (
    <AppShell>
      <main className="mx-auto max-w-5xl px-5 py-14 sm:px-8 lg:py-20">
        <p className="label-eyebrow">Completed liga</p>
        <h1 className="mt-3 text-3xl sm:text-4xl">Results unavailable</h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
          The completed-season source could not be loaded. Try refreshing the page.
        </p>
      </main>
    </AppShell>
  );
}
