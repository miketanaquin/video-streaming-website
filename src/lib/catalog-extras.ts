import "server-only";
import { normalizeMovie, type RawMovie } from "./catalog";
import type { MediaType, ScreenTitle, SearchResult, SearchType } from "./films";
import { tmdbList, tmdbLookup } from "./tmdb";
import { normalizeShow, type RawShow } from "./tv";

type NamedResult = { id: number; name: string; adult?: boolean; profile_path?: string | null;
  poster_path?: string | null; known_for_department?: string };

export function searchCatalog(type: SearchType, query: string, page: number) {
  const params = { query, page: String(page), include_adult: "false" };
  const titleResult = ({ id, mediaType, title, poster, year }: ScreenTitle): SearchResult =>
    ({ id, mediaType, title, poster, subtitle: year });
  if (type === "movie") return tmdbList("/search/movie",
    (raw: RawMovie) => titleResult(normalizeMovie(raw)), params, false);
  if (type === "tv") return tmdbList("/search/tv",
    (raw: RawShow) => titleResult(normalizeShow(raw)), params, false);
  return tmdbList(`/search/${type}`, (raw: NamedResult): SearchResult => ({
    id: raw.id, mediaType: type, title: raw.name,
    poster: (type === "person" ? raw.profile_path : raw.poster_path) ?? null,
    subtitle: raw.known_for_department,
  }), params, false);
}

type RawCredit = NamedResult & { character?: string; job?: string; roles?: { character: string }[];
  jobs?: { job: string }[] };
export type Credit = { id: number; name: string; role: string; photo: string | null };

function creditPeople(credits: RawCredit[], getRole: (credit: RawCredit) => string) {
  const people = new Map<number, Credit>();
  for (const credit of credits) {
    if (credit.adult) continue;
    const role = getRole(credit);
    const previous = people.get(credit.id);
    const roles = previous?.role ? previous.role.split(", ") : [];
    if (role && !roles.includes(role)) roles.push(role);
    people.set(credit.id, { id: credit.id, name: credit.name, role: roles.join(", "), photo: credit.profile_path ?? previous?.photo ?? null });
  }
  return [...people.values()];
}

export function titleCredits(type: MediaType, id: number) {
  const endpoint = type === "tv" ? "aggregate_credits" : "credits";
  return tmdbLookup(`/${type}/${id}/${endpoint}`, (raw: { cast: RawCredit[]; crew: RawCredit[] }) => ({
    cast: creditPeople(raw.cast, credit => credit.character || credit.roles?.[0]?.character || ""),
    crew: creditPeople(raw.crew, credit => credit.job || credit.jobs?.[0]?.job || ""),
  }));
}

type FilmographyItem = (RawMovie & { media_type: "movie" }) | (RawShow & { media_type: "tv" });
export function personDetails(id: number) {
  return tmdbLookup(`/person/${id}`, (raw: NamedResult & { biography?: string; birthday?: string | null;
    place_of_birth?: string | null; combined_credits?: { cast: FilmographyItem[]; crew: FilmographyItem[] } }) => {
    if (raw.adult) return null;
    const credits = raw.combined_credits;
    const titles = new Map<string, ScreenTitle>();
    for (const item of [...(credits?.cast ?? []), ...(credits?.crew ?? [])]) {
      if (item.adult) continue;
      if (item.media_type !== "movie" && item.media_type !== "tv") continue;
      const title = item.media_type === "movie" ? normalizeMovie(item) : normalizeShow(item);
      titles.set(`${title.mediaType}:${title.id}`, title);
    }
    return {
      name: raw.name, photo: raw.profile_path ?? null, biography: raw.biography, birthday: raw.birthday,
      birthplace: raw.place_of_birth, department: raw.known_for_department,
      credits: credits ? [...titles.values()].sort((a, b) => b.year.localeCompare(a.year)) : null,
    };
  }, { append_to_response: "combined_credits" });
}

export function collectionDetails(id: number) {
  return tmdbLookup(`/collection/${id}`, (raw: NamedResult & { overview?: string; parts: RawMovie[] }) => raw.adult ? null : ({
    name: raw.name, overview: raw.overview, poster: raw.poster_path ?? null,
    movies: raw.parts.filter(item => !item.adult).map(normalizeMovie),
  }));
}

export type MovieReview = {
  id: string;
  author: string;
  content: string;
  created_at?: string;
  author_details?: { rating?: number | null };
};

export function movieReviews(id: number) {
  return tmdbLookup(`/movie/${id}/reviews`, (raw: { results: MovieReview[] }) => raw.results);
}

export function relatedMovies(id: number) {
  return tmdbList(`/movie/${id}/recommendations`, normalizeMovie);
}

export type Provider = { provider_id: number; provider_name: string; logo_path?: string | null };
export type ProviderGroups = {
  link?: string;
  flatrate?: Provider[];
  rent?: Provider[];
  buy?: Provider[];
  free?: Provider[];
  ads?: Provider[];
};
export function watchProviders(type: MediaType, id: number) {
  return tmdbLookup(`/${type}/${id}/watch/providers`, (raw: { results: Record<string, ProviderGroups> }) => raw.results);
}
