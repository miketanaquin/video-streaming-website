import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Artwork } from "@/components/artwork";
import { DetailUnavailable, TitleAvailability, TitleHeader, TitlePeople } from "@/components/title-details";
import { validMediaId } from "@/lib/films";
import { movieImage } from "@/lib/images";
import { showDetails } from "@/lib/tv";

export default async function ShowPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validMediaId(id)) notFound();
  const { value, source } = await showDetails(Number(id));
  if (source === "unavailable") return <DetailUnavailable title="Show" href="/shows" label="Browse shows" />;
  if (!value) notFound();

  const { show, genres, status, seasons } = value;
  return <>
    <TitleHeader title={show} tags={genres.map(genre => genre.name)} metadata={status ? [status] : []} />
    <div className="shell title-sections">
      <TitlePeople title={show} />
      <TitleAvailability title={show} />
      {seasons.length > 0 && <section className="section detail-section">
        <h2>Seasons</h2>
        <ul className="season-list">{seasons.map(season => <li key={season.id}>
          <Link className="compact-card" href={`/tv/${show.id}/season/${season.season_number}`}>
            <Artwork className="season-poster" src={movieImage(season.poster_path ?? null, "w185")} />
            <span><strong>{season.name}</strong><small>{season.episode_count} {season.episode_count === 1 ? "episode" : "episodes"}</small></span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </li>)}</ul>
      </section>}
    </div>
  </>;
}
