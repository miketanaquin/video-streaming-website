import { notFound } from "next/navigation";
import { Artwork } from "@/components/artwork";
import { Biography, Filmography } from "@/components/person-profile";
import { DetailUnavailable } from "@/components/title-details";
import { personDetails } from "@/lib/catalog-extras";
import { validMediaId } from "@/lib/films";
import { movieImage } from "@/lib/images";

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validMediaId(id)) notFound();
  const { value, source } = await personDetails(Number(id));
  if (source === "unavailable") return <DetailUnavailable title="Profile" href="/" label="Back to Home" />;
  if (!value) notFound();

  return <div className="shell interior">
    <div className="entity-intro">
      <Artwork className="detail-poster" src={movieImage(value.photo)} />
      <div>
        <h1>{value.name}</h1>
        {value.department && <p className="muted">{value.department}</p>}
        {(value.birthday || value.birthplace) && <p className="film-meta title-meta">
          {value.birthday && <time dateTime={value.birthday}>{value.birthday}</time>}
          {value.birthplace && <span>{value.birthplace}</span>}
        </p>}
        <Biography text={value.biography?.trim() || "No biography is available."} />
      </div>
    </div>
    {value.credits ? <Filmography credits={value.credits} /> : <section className="section detail-section">
      <h2>Movie and TV credits</h2>
      <p className="muted">Credits couldn’t load.</p>
    </section>}
  </div>;
}
