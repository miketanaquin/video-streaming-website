import "server-only";

export type Source = "live" | "unavailable";
export type Lookup<T> = { value: T | null; source: Source };
export const TMDB_PAGE_LIMIT = 500;

export type RawVideos = { results: { site: string; type: string; key: string; official?: boolean }[] };

export function trailerKey(videos?: RawVideos) {
  const trailers = videos?.results.filter(({ site, type, key }) =>
    site === "YouTube" && type === "Trailer" && /^[\w-]{11}$/.test(key));
  return (trailers?.find(({ official }) => official) ?? trailers?.[0])?.key;
}

async function tmdb<T>(path: string, params: Record<string, string>, cached: boolean): Promise<T | null> {
  const token = process.env.TMDB_ACCESS_TOKEN?.trim();
  if (!token) throw new Error("TMDB access token is missing");
  const url = new URL("https://api.themoviedb.org/3" + path);
  url.search = new URLSearchParams({ language: "en-US", ...params }).toString();
  const response = await fetch(url, {
    headers: { Authorization: "Bearer " + token, Accept: "application/json" },
    signal: AbortSignal.timeout(5000),
    ...(cached ? { next: { revalidate: 3600 } } : { cache: "no-store" }),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("TMDB returned HTTP " + response.status);
  return response.json() as Promise<T>;
}

export async function tmdbLookup<Raw, T>(
  path: string, normalize: (raw: Raw) => T | null, params: Record<string, string> = {},
): Promise<Lookup<T>> {
  try {
    const raw = await tmdb<Raw>(path, params, true);
    return { value: raw === null ? null : normalize(raw), source: "live" };
  } catch {
    return { value: null, source: "unavailable" };
  }
}

export async function tmdbList<Raw extends { adult?: boolean; id: number }, T>(
  path: string, normalize: (raw: Raw) => T, params: Record<string, string> = {}, cached = true,
) {
  try {
    const data = await tmdb<{ results: Raw[]; total_pages: number }>(path, params, cached);
    if (!data) throw new Error("TMDB listing unavailable");
    return {
      results: data.results.filter(item => !item.adult).map(normalize),
      pages: Math.min(data.total_pages, TMDB_PAGE_LIMIT),
      source: "live" as const,
    };
  } catch {
    return { results: [], pages: 0, source: "unavailable" as const };
  }
}
