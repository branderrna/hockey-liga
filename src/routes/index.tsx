import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { LandingShell } from "@/components/site";
import { InlineSelect } from "@/components/my-team-picker";
import { SEASON, activeLigas, teamsOf, type DivisionId } from "@/data/league";
import { NO_TEAM, useMyTeam } from "@/lib/my-team";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `${SEASON.name} — Schedules & League Tables` },
      {
        name: "description",
        content: `Pick your liga and team to see your schedule, scores and league table for the ${SEASON.year} Hockey Liga season, played across Singapore.`,
      },
      { property: "og:title", content: `${SEASON.name} — Schedules & League Tables` },
      {
        property: "og:description",
        content: `Weekend schedules and standings across every ${SEASON.year} Hockey Liga.`,
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (activeLigas.length > 0 ? <LandingPage /> : <SeasonNotOutPage />),
});

/** Between a new season being switched on and its fixtures being published. */
function SeasonNotOutPage() {
  return (
    <LandingShell>
      <main className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-24 lg:py-28">
        <p className="label-eyebrow">{SEASON.name}</p>
        <h1 className="mt-6 text-3xl leading-tight font-normal tracking-tight sm:text-5xl">
          {SEASON.year} fixtures aren&rsquo;t out yet
        </h1>
        <p className="mt-6 max-w-lg text-base leading-relaxed text-muted-foreground">
          They&rsquo;ll appear here once they&rsquo;re published. Until then, every completed liga
          is still here.
        </p>
        <Link
          to="/ligas"
          className="group mt-12 inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2.5 text-base font-semibold text-primary-foreground sm:text-lg"
        >
          See completed ligas
          <ArrowRight
            className="size-4 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      </main>
    </LandingShell>
  );
}

function LandingPage() {
  const { divisionId, teamId, setMyTeam } = useMyTeam();
  const navigate = useNavigate();

  const ligaOptions = activeLigas.map((liga) => ({
    value: liga.divisionId,
    label: liga.name,
  }));
  const teamOptions = divisionId
    ? teamsOf(divisionId).map((team) => ({ value: team.id, label: team.name }))
    : [];

  const ready = !!divisionId && !!teamId;

  return (
    <LandingShell>
      <main className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-24 lg:py-28">
        <p className="label-eyebrow">{SEASON.name}</p>

        <h1 className="mt-6 flex flex-col items-start gap-3 text-2xl leading-tight font-normal tracking-tight sm:gap-4 sm:text-4xl">
          <span>I play in</span>
          <InlineSelect
            placeholder="which liga"
            value={divisionId}
            options={ligaOptions}
            uppercase
            className="text-3xl sm:text-5xl"
            onChange={(next) => setMyTeam({ divisionId: next as DivisionId, teamId: null })}
          />
          <span>for</span>
          <InlineSelect
            placeholder="which team"
            value={teamId}
            options={teamOptions}
            disabled={!divisionId}
            className="text-3xl sm:text-5xl"
            onChange={(next) => setMyTeam({ divisionId, teamId: next })}
          />
        </h1>

        <div className="mt-12">
          <button
            type="button"
            disabled={!ready}
            onClick={() => {
              if (divisionId) navigate({ to: "/liga/$slug", params: { slug: divisionId } });
            }}
            className={`group inline-flex items-center gap-2 rounded-sm px-4 py-2.5 text-base font-semibold transition-colors sm:text-lg ${
              ready
                ? "bg-primary text-primary-foreground"
                : "pointer-events-none bg-secondary text-muted-foreground/60"
            }`}
          >
            Proceed
            <ArrowRight
              className="size-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* The liga manager runs every liga rather than playing in one, so his
            way in drops the team selection entirely. */}
        <Link to="/ligas" onClick={() => setMyTeam(NO_TEAM)} className="group mt-10 inline-block">
          <span className="text-sm underline decoration-border underline-offset-4 transition-colors group-hover:text-foreground group-hover:decoration-foreground">
            I am Gopal
          </span>
          <span className="meta-mono mt-1.5 block">browse every liga</span>
        </Link>
      </main>
    </LandingShell>
  );
}
