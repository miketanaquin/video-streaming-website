import { notFound } from "next/navigation";
import { Artwork } from "@/components/artwork";
import { TitleGrid } from "@/components/catalog-ui";
import { DetailUnavailable } from "@/components/title-details";
import { collectionDetails } from "@/lib/catalog-extras";
import { validMediaId } from "@/lib/films";
import { movieImage } from "@/lib/images";

export default async function CollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validMediaId(id)) notFound();
  const { value, source } = await collectionDetails(Number(id));
  if (source === "unavailable") return <DetailUnavailable title="Collection" href="/movies" label="Browse movies" />;
  if (!value) notFound();

  return <div className="shell interior">
    <div className="entity-intro">
      <Artwork className="detail-poster" src={movieImage(value.poster)} />
      <div><h1>{value.name}</h1>{value.overview && <p className="page-intro">{value.overview}</p>}</div>
    </div>
    <section className="section detail-section">
      <h2>Movies in this collection</h2>
      <TitleGrid titles={value.movies} empty="No movies are listed in this collection." />
    </section>
  </div>;
}
