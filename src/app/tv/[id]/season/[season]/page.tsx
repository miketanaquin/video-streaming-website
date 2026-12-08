import Link from "next/link";
import { notFound } from "next/navigation";
import { Artwork } from "@/components/artwork";
import { SeasonEpisodes } from "@/components/season-episodes";
import { DetailUnavailable } from "@/components/title-details";
import { validMediaId } from "@/lib/films";
import { movieImage } from "@/lib/images";
import { seasonDetails, showDetails } from "@/lib/tv";

export default async function SeasonPage({ params }: { params: Promise<{ id: string; season: string }> }) {
  const { id, season } = await params;
  if (!validMediaId(id) || !/^\d{1,5}$/.test(season)) notFound();
  const showPath = `/tv/${id}`;
  const parent = await showDetails(Number(id));
  if (parent.source === "unavailable") return <DetailUnavailable title="Season" href={showPath} label="Back to show" />;
  if (!parent.value) notFound();
  const { value, source } = await seasonDetails(Number(id), Number(season));
  if (source === "unavailable") return <DetailUnavailable title="Season" href={showPath} label="Back to show" />;
  if (!value) notFound();

  return <div className="shell interior">
    <Link className="back-link" href={showPath}>{parent.value.show.title}</Link>
    <div className="entity-intro">
      <Artwork className="detail-poster" src={movieImage(value.poster_path ?? null)} />
      <div><h1>{value.name}</h1>{value.overview && <p className="page-intro">{value.overview}</p>}</div>
    </div>
    <SeasonEpisodes key={value.season_number} showPath={showPath} seasonNumber={value.season_number} seasonName={value.name} seasons={parent.value.seasons}
      episodes={value.episodes} />
  </div>;
}
