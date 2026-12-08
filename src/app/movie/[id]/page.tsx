import { notFound } from "next/navigation";
import { DetailUnavailable, MovieExtras, TitleAvailability, TitleHeader, TitlePeople } from "@/components/title-details";
import { movieDetails } from "@/lib/catalog";
import { genreName, validMediaId } from "@/lib/films";

export default async function MoviePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validMediaId(id)) notFound();
  const { movie, source } = await movieDetails(Number(id));
  if (source === "unavailable") return <DetailUnavailable title="Film" href="/movies" label="Browse movies" />;
  if (!movie) notFound();

  return <>
    <TitleHeader title={movie} tags={movie.genres.map(genreName).filter(Boolean)}
      metadata={movie.runtime ? [`${movie.runtime} min`] : []} />
    <div className="shell title-sections">
      <TitlePeople title={movie} />
      <TitleAvailability title={movie} />
      <MovieExtras id={movie.id} />
    </div>
  </>;
}
