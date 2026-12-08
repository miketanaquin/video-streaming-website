import { Suspense } from "react";
import { TitleCard } from "@/components/cards";
import { CatalogStatus } from "@/components/catalog-ui";
import { Hero } from "@/components/hero";
import { MovieRail } from "@/components/movie-rail";
import { Picks } from "@/components/picks";
import { UpcomingMovies } from "@/components/upcoming-movies";
import { popularMovies, recentlyReleased, topRatedMovies, trending } from "@/lib/catalog";
import { trendingShows } from "@/lib/tv";

export const revalidate = 3600;

async function HomeMovieRow({ feed, title, sectionId, unavailable, ranked = false }: {
  feed: ReturnType<typeof recentlyReleased>; title: string; sectionId: string; unavailable: string; ranked?: boolean;
}) {
  const { movies, source } = await feed;
  return <MovieRail title={title} sectionId={sectionId}
    status={source === "unavailable" ? <p className="notice" role="status">{unavailable}</p> : null}>
    {movies.length ? movies.map((movie, index) => <TitleCard key={movie.id} title={movie}
      rank={ranked ? index + 1 : undefined} />) : null}
  </MovieRail>;
}

export default async function Home() {
  const releases = recentlyReleased();
  const topRated = topRatedMovies();
  const [{ movies, source }, shows] = await Promise.all([trending(), trendingShows()]);
  const featured = movies.filter(movie => movie.backdrop).slice(0, 4);
  const trendingCards = movies.slice(0, 12);
  const popular = await popularMovies(trendingCards);
  return <>
    <Hero movies={featured.length ? featured : movies.slice(0, 4)} />
    <div className="shell home-content">
      <MovieRail title="Trending Movies" sectionId="trending" browse={{ href: "/movies", label: "Browse movies" }}
        status={source === "unavailable" ? <CatalogStatus /> : null}>
        {trendingCards.length ? trendingCards.map(movie => <TitleCard key={movie.id} title={movie} />) : null}
      </MovieRail>
      <Suspense fallback={<MovieRail title="Top Rated" sectionId="top-rated"
        status={<p className="notice" role="status">Loading top-rated movies…</p>}>{null}</MovieRail>}>
        <HomeMovieRow feed={topRated} title="Top Rated" sectionId="top-rated" ranked
          unavailable="Top-rated movies couldn’t load." />
      </Suspense>
      <MovieRail title="Trending TV Shows" sectionId="trending-shows" browse={{ href: "/shows", label: "Browse shows" }}
        status={shows.source === "unavailable" ? <CatalogStatus /> : null}>
        {shows.results.length ? shows.results.slice(0, 12).map(show => <TitleCard key={show.id} title={show} />) : null}
      </MovieRail>
      <Picks />
      <Suspense fallback={<section className="section" aria-label="Recently Released">
        <div className="section-heading"><h2>Recently Released</h2></div>
        <p className="notice" role="status">Loading recent releases…</p>
      </section>}><HomeMovieRow feed={releases} title="Recently Released" sectionId="recently-released"
        unavailable="Recent releases couldn’t load." /></Suspense>
      {(popular?.length || (popular === null && source === "live")) ? <MovieRail title="Popular Movies" sectionId="popular-movies"
        browse={{ href: "/movies", label: "Browse movies" }} status={popular === null ? <CatalogStatus /> : null}>
        {popular?.map(movie => <TitleCard key={movie.id} title={movie} />) ?? null}
      </MovieRail> : null}
      <UpcomingMovies />
    </div>
  </>;
}
