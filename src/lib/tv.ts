import "server-only";
import { pageNumber } from "./catalog";
import type { Show } from "./films";
import { tmdbList, tmdbLookup, trailerKey, type RawVideos } from "./tmdb";

type Genre = { id: number; name: string };
export type Season = { id: number; name: string; season_number: number; episode_count: number; poster_path?: string | null };
export type RawShow = {
  id: number;
  name: string;
  first_air_date?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  adult?: boolean;
  genre_ids?: number[];
  genres?: Genre[];
  vote_average?: number;
  videos?: RawVideos;
  seasons?: Season[];
  status?: string;
};
export type Episode = {
  id: number;
  name: string;
  episode_number: number;
  overview?: string;
  air_date?: string;
  runtime?: number | null;
  still_path?: string | null;
};

export function normalizeShow(show: RawShow): Show {
  return {
    mediaType: "tv", id: show.id, title: show.name, year: show.first_air_date?.slice(0, 4) || "",
    overview: show.overview || "", poster: show.poster_path ?? null, backdrop: show.backdrop_path ?? null,
    genres: show.genre_ids ?? show.genres?.map(genre => genre.id) ?? [],
    rating: show.vote_average ?? 0, trailer: trailerKey(show.videos),
  };
}

export function trendingShows() {
  return tmdbList("/trending/tv/week", normalizeShow);
}

export function discoverShows(genre: number | undefined, year: string, pageParam: string | undefined) {
  return tmdbList("/discover/tv", normalizeShow, {
    include_adult: "false", sort_by: "popularity.desc", page: String(pageNumber(pageParam)),
    ...(genre ? { with_genres: String(genre) } : {}),
    ...(year ? { first_air_date_year: year } : {}),
  });
}

export function tvGenres() {
  return tmdbLookup("/genre/tv/list", (raw: { genres: Genre[] }) => raw.genres);
}

export function showDetails(id: number) {
  return tmdbLookup("/tv/" + id, (raw: RawShow) => raw.adult ? null : {
    show: normalizeShow(raw), genres: raw.genres ?? [], seasons: raw.seasons ?? [], status: raw.status,
  }, { append_to_response: "videos" });
}

export function seasonDetails(id: number, season: number) {
  return tmdbLookup(`/tv/${id}/season/${season}`, (raw: Season & { overview?: string; episodes: Episode[] }) => raw);
}

export function episodeDetails(id: number, season: number, episode: number) {
  return tmdbLookup(`/tv/${id}/season/${season}/episode/${episode}`, (raw: Episode) => raw);
}
