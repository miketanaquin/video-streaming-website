"use client";

import { useEffect, useState } from "react";
import type { Movie } from "@/lib/films";
import { countryName } from "@/lib/watch-region";
import { TitleCard } from "./cards";
import { MovieRail } from "./movie-rail";

type Upcoming = { movies: Movie[] | null; region: string | null };

export function UpcomingMovies() {
  const [upcoming, setUpcoming] = useState<Upcoming>();

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/movies/upcoming", { signal: controller.signal });
        const { movies, region }: Upcoming = await response.json();
        if (!controller.signal.aborted) setUpcoming({ movies: response.ok ? movies : null, region });
      } catch {
        if (!controller.signal.aborted) setUpcoming({ movies: null, region: null });
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  if (!upcoming || upcoming.movies?.length === 0) return null;

  const { movies, region } = upcoming;
  return <MovieRail title="Upcoming" sectionId="upcoming"
    status={<>
      {region && <p className="muted">Theatrical releases · {countryName(region)}</p>}
      {movies === null && <p className="notice" role="status">Upcoming movies couldn’t load.</p>}
    </>}>
    {movies?.map(movie => <TitleCard key={movie.id} title={movie} />) ?? null}
  </MovieRail>;
}
