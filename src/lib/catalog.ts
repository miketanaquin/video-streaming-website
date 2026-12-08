import "server-only";
import type { Movie } from "./films";
import { tmdbList, tmdbLookup, TMDB_PAGE_LIMIT, trailerKey, type RawVideos, type Source } from "./tmdb";

export type RawMovie = {
  id: number;
  title: string;
  overview?: string;
  release_date?: string;
  poster_path?: string;
  backdrop_path?: string;
  genre_ids?: number[];
  genres?: { id: number }[];
  vote_average?: number;
  runtime?: number;
  adult?: boolean;
  videos?: RawVideos;
  belongs_to_collection?: { id: number } | null;
};
type MovieList = { movies: Movie[]; pages: number; source: Source };

const EXPLORE_BATCH_SIZE = 2;

function uniqueMovies(movies: Movie[], excluded: Movie[] = []) {
  const seen = new Set(excluded.map(movie => movie.id));
  return movies.filter(movie => {
    if (seen.has(movie.id)) return false;
    seen.add(movie.id);
    return true;
  });
}

export function normalizeMovie(movie: RawMovie): Movie {
  return {
    mediaType: "movie", id: movie.id, title: movie.title, overview: movie.overview || "",
    year: movie.release_date?.slice(0, 4) || "", poster: movie.poster_path || null,
    backdrop: movie.backdrop_path || null,
    genres: movie.genre_ids ?? movie.genres?.map(({ id }) => id) ?? [],
    rating: movie.vote_average || 0, runtime: movie.runtime || undefined,
    trailer: trailerKey(movie.videos), collectionId: movie.belongs_to_collection?.id,
  };
}

async function list(path: string, params: Record<string, string>, cached = true): Promise<MovieList> {
  const { results, ...status } = await tmdbList(path, normalizeMovie, params, cached);
  return { movies: results, ...status };
}

export function trending() {
  return list("/trending/movie/week", {});
}

async function homeMovieList(path: string, params: Record<string, string> = {}) {
  const result = await list(path, params);
  return { ...result, movies: uniqueMovies(result.movies).slice(0, 12) };
}

export function topRatedMovies() {
  return homeMovieList("/movie/top_rated");
}

export function upcomingMovies(region?: string) {
  return homeMovieList("/movie/upcoming", region ? { region } : {});
}

export function recentlyReleased() {
  const today = new Date();
  const firstDay = new Date(today);
  firstDay.setUTCDate(today.getUTCDate() - 89);
  return homeMovieList("/discover/movie", {
    "primary_release_date.gte": firstDay.toISOString().slice(0, 10),
    "primary_release_date.lte": today.toISOString().slice(0, 10),
    sort_by: "popularity.desc", include_adult: "false",
  });
}

export function discover(genre: number | undefined, year: string, page: number) {
  return list("/discover/movie", {
    include_adult: "false", sort_by: "popularity.desc", page: String(page),
    ...(genre ? { with_genres: String(genre) } : {}),
    ...(year ? { primary_release_year: year } : {}),
  });
}

export async function popularMovies(excluded: Movie[]) {
  const first = await discover(undefined, "", 1);
  if (first.source !== "live") return null;

  const limit = 12;
  const movies = uniqueMovies(first.movies, excluded).slice(0, limit);
  if (movies.length === limit || first.pages < 2) return movies;

  const second = await discover(undefined, "", 2);
  return [...movies, ...uniqueMovies(second.movies, [...excluded, ...movies])].slice(0, limit);
}

export async function exploreMovies(genre: number | undefined, year: string, pageParam: string | undefined) {
  const page = Math.min(pageNumber(pageParam), TMDB_PAGE_LIMIT / EXPLORE_BATCH_SIZE);
  const firstPage = (page - 1) * EXPLORE_BATCH_SIZE + 1;
  const first = await discover(genre, year, firstPage);
  const pages = Math.ceil(first.pages / EXPLORE_BATCH_SIZE);
  const results = { ...first, movies: uniqueMovies(first.movies), page, pages, incomplete: false };
  if (first.source !== "live" || firstPage >= first.pages) return results;

  const secondPage = firstPage + 1;
  const second = await discover(genre, year, secondPage);
  if (second.source !== "live") return { ...results, incomplete: true };
  if (second.pages < secondPage) return { ...results, pages: Math.ceil(second.pages / EXPLORE_BATCH_SIZE) };

  return { ...results, movies: uniqueMovies([...results.movies, ...second.movies]) };
}

export function searchMovies(query: string, page: number) {
  return list("/search/movie", { query, page: String(page), include_adult: "false" }, false);
}

export async function movieDetails(id: number): Promise<{ movie: Movie | null; source: Source }> {
  const { value: movie, source } = await tmdbLookup("/movie/" + id,
    (raw: RawMovie) => raw.adult ? null : normalizeMovie(raw), { append_to_response: "videos" });
  return { movie, source };
}

export async function getPicks(genre: number, duration?: number): Promise<MovieList & { incomplete: boolean }> {
  const result = await list("/discover/movie", {
    with_genres: String(genre),
    ...(duration === undefined ? {} : { "with_runtime.gte": "1", "with_runtime.lte": String(duration) }),
    sort_by: "popularity.desc", include_adult: "false",
  });
  if (result.source !== "live" || duration === undefined) {
    return { ...result, movies: uniqueMovies(result.movies).slice(0, 3), incomplete: false };
  }
  const details = await Promise.all(uniqueMovies(result.movies).slice(0, 6).map(movie => movieDetails(movie.id)));
  const movies = details.flatMap(({ movie }) => movie?.runtime && movie.runtime <= duration ? [movie] : []).slice(0, 3);
  const failed = details.some(item => item.source === "unavailable");
  return {
    ...result,
    source: failed && !movies.length ? "unavailable" : "live",
    movies,
    incomplete: failed && movies.length > 0,
  };
}

export function pageNumber(value: string | undefined) {
  return value && /^\d{1,3}$/.test(value) ? Math.max(1, Math.min(TMDB_PAGE_LIMIT, Number(value))) : 1;
}
