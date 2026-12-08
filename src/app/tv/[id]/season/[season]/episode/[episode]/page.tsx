import Link from "next/link";
import { notFound } from "next/navigation";
import { Artwork } from "@/components/artwork";
import { DetailUnavailable } from "@/components/title-details";
import { validMediaId } from "@/lib/films";
import { movieImage } from "@/lib/images";
import { episodeDetails, showDetails } from "@/lib/tv";

export default async function EpisodePage({ params }: { params: Promise<{ id: string; season: string; episode: string }> }) {
  const { id, season, episode } = await params;
  if (!validMediaId(id) || !/^\d{1,5}$/.test(season) || !/^\d{1,5}$/.test(episode)) notFound();
  const seasonPath = `/tv/${id}/season/${season}`;
  const parent = await showDetails(Number(id));
  if (parent.source === "unavailable") return <DetailUnavailable title="Episode" href={seasonPath} label="Back to season" />;
  if (!parent.value) notFound();
  const { value, source } = await episodeDetails(Number(id), Number(season), Number(episode));
  if (source === "unavailable") return <DetailUnavailable title="Episode" href={seasonPath} label="Back to season" />;
  if (!value) notFound();

  return <div className="shell interior">
    <Link className="back-link" href={seasonPath}>{parent.value.show.title} · {Number(season) === 0 ? "Specials" : `Season ${Number(season)}`}</Link>
    <h1>{value.name}</h1>
    <p className="film-meta title-meta">
      <span>Episode {value.episode_number}</span>
      {value.air_date && <time dateTime={value.air_date}>{value.air_date}</time>}
      {value.runtime ? <span>{value.runtime} min</span> : null}
    </p>
    {value.still_path && <Artwork className="episode-still" src={movieImage(value.still_path, "w1280")} />}
    <p className="page-intro">{value.overview || "A synopsis is unavailable for this episode."}</p>
  </div>;
}
