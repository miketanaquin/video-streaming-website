import { Suspense } from "react";
import { headers } from "next/headers";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { movieReviews, relatedMovies, titleCredits, watchProviders } from "@/lib/catalog-extras";
import type { MediaRef, ScreenTitle } from "@/lib/films";
import { movieImage } from "@/lib/images";
import { countryName, viewerCountry } from "@/lib/watch-region";
import { Artwork } from "./artwork";
import { TitleGrid } from "./catalog-ui";
import { MovieReviewCard } from "./movie-review";
import { Trailer } from "./playback";
import { TitleCredits } from "./title-credits";
import { SaveTitle } from "./viewer-actions";
import { WhereToWatch } from "./where-to-watch";

export function DetailUnavailable({ title, href, label }: { title: string; href: string; label: string }) {
  return <div className="shell interior">
    <h1>{title} unavailable</h1>
    <p className="page-intro">TMDB couldn’t load these details. Try again in a moment.</p>
    <Link className="button secondary" href={href}>{label}</Link>
  </div>;
}

export function TitleHeader({ title, tags, metadata }: { title: ScreenTitle; tags: string[]; metadata?: string[] }) {
  const isTV = title.mediaType === "tv";
  const actions = title.mediaType === "movie" && title.collectionId ? <div className="title-list-actions">
    <SaveTitle title={title} />
    <Link className="button secondary" href={`/collection/${title.collectionId}`}>
      View film collection <ChevronRight size={16} aria-hidden="true" />
    </Link>
  </div> : <SaveTitle title={title} />;
  return <article className="detail">
    <Artwork className="detail-backdrop" src={movieImage(title.backdrop, "w1280")} eager />
    <div className="detail-shade" />
    <div className="shell detail-content">
      <Link href={isTV ? "/shows" : "/movies"} className="back-link">
        <ChevronLeft size={18} aria-hidden="true" /> {isTV ? "Browse shows" : "Browse movies"}
      </Link>
      <div className="detail-grid">
        <Artwork className="detail-poster" src={movieImage(title.poster)} />
        <div>
          {tags.length > 0 && <div className="eyebrow">{tags.join(" · ")}</div>}
          <h1>{title.title}</h1>
          <div className="film-meta title-meta">
            {[title.year, ...(metadata ?? [])].filter(Boolean).map(label => <span key={label}>{label}</span>)}
            {title.rating > 0 && <span className="rated"><Star size={16} fill="currentColor" aria-hidden="true" /> {title.rating.toFixed(1)}</span>}
          </div>
          <p className="page-intro">{title.overview || "A synopsis is unavailable for this title."}</p>
          {title.trailer ? <Trailer id={title.trailer} title={title.title}>{actions}</Trailer> : <>
            <div className="detail-actions">{actions}</div>
            <p className="muted trailer-note">No trailer available for this title.</p>
          </>}
        </div>
      </div>
    </div>
  </article>;
}

async function CreditsSection({ id, mediaType }: MediaRef) {
  const { value, source } = await titleCredits(mediaType, id);
  if (!value?.cast.length && !value?.crew.length && source === "live") return null;
  return <section className="section detail-section" aria-labelledby="credits-heading">
    <h2 id="credits-heading" className="sr-only">Cast and crew</h2>
    {value ? <TitleCredits cast={value.cast} crew={value.crew} /> : <p className="muted">Credits couldn’t load.</p>}
  </section>;
}

export function TitlePeople({ title }: { title: ScreenTitle }) {
  return <Suspense><CreditsSection id={title.id} mediaType={title.mediaType} /></Suspense>;
}

async function WatchSection({ id, mediaType }: MediaRef) {
  const country = viewerCountry(await headers());
  if (!country) return <WhereToWatch />;

  const { value } = await watchProviders(mediaType, id);
  return <WhereToWatch country={countryName(country)} listings={value ? value[country] : null} />;
}

export function TitleAvailability({ title }: { title: ScreenTitle }) {
  return <Suspense><WatchSection id={title.id} mediaType={title.mediaType} /></Suspense>;
}

async function ReviewsSection({ id }: { id: number }) {
  const { value, source } = await movieReviews(id);
  if (!value?.length && source === "live") return null;
  return <section className="section detail-section" aria-labelledby="tmdb-reviews-heading">
    <h2 id="tmdb-reviews-heading">TMDB reviews</h2>
    {value ? <>
      <ul className="review-list">{value.slice(0, 4).map(review => <li key={review.id}>
        <MovieReviewCard review={review} />
      </li>)}</ul>
      <a className="external-text" href={`https://www.themoviedb.org/movie/${id}/reviews`} target="_blank" rel="noopener">More reviews on TMDB</a>
    </> : <p className="muted">Reviews couldn’t load.</p>}
  </section>;
}

async function RelatedSection({ id }: { id: number }) {
  const { results, source } = await relatedMovies(id);
  if (!results.length && source === "live") return null;
  return <section className="section detail-section">
    <h2>Related movies</h2>
    {source === "live" ? <TitleGrid titles={results.slice(0, 12)} /> : <p className="muted">Recommendations couldn’t load.</p>}
  </section>;
}

export function MovieExtras({ id }: { id: number }) {
  return <>
    <Suspense><ReviewsSection id={id} /></Suspense>
    <Suspense><RelatedSection id={id} /></Suspense>
  </>;
}
