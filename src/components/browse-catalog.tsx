import { exploreMovies, pageNumber } from "@/lib/catalog";
import { genres, validMediaId } from "@/lib/films";
import { discoverShows, tvGenres } from "@/lib/tv";
import { CatalogStatus, Pagination, TitleGrid } from "./catalog-ui";
import { BrowseFilters } from "./browse-filters";

export type BrowseParams = Promise<Record<string, string | string[] | undefined>>;

export async function BrowseCatalog({ type, searchParams }: { type: "movie" | "tv"; searchParams: BrowseParams }) {
  const params = await searchParams;
  const isTV = type === "tv";
  const heading = isTV ? "Shows" : "Movies";
  const route = isTV ? "/shows" : "/movies";
  const yearLabel = isTV ? "First-air year" : "Release year";
  const genreList = isTV ? (await tvGenres()).value : Object.entries(genres).map(([id, name]) => ({ id: Number(id), name }));
  const genre = typeof params.genre === "string" && validMediaId(params.genre) ? Number(params.genre) : undefined;
  const selectedGenre = genre && (!genreList || genreList.some(item => item.id === genre)) ? genre : undefined;
  const year = typeof params.year === "string" && /^\d{4}$/.test(params.year) ? params.year : "";
  const pageParam = typeof params.page === "string" ? params.page : undefined;

  const catalog = isTV
    ? await discoverShows(selectedGenre, year, pageParam).then(result => ({
      ...result, titles: result.results, page: pageNumber(pageParam), incomplete: false,
    }))
    : await exploreMovies(selectedGenre, year, pageParam).then(result => ({ ...result, titles: result.movies }));
  const { titles, page, pages, source, incomplete } = catalog;
  const query = { genre: selectedGenre?.toString() ?? "", year };
  const retryQuery = new URLSearchParams({ ...query, page: String(page) });
  const genreOptions = genreList && [{ value: "", label: "All genres" },
    ...[...genreList].sort((a, b) => a.name.localeCompare(b.name)).map(({ id, name }) => ({ value: String(id), label: name }))];

  return <div className="shell interior">
    <BrowseFilters heading={heading} route={route} page={page}
      genres={genreOptions} applied={query} yearLabel={yearLabel} />
    {incomplete && <div className="notice catalog-retry">
      <p role="status">Some movies on this page couldn’t load.</p>
      <a className="button secondary" href={`${route}?${retryQuery}`}>Retry</a>
    </div>}
    {source === "unavailable" ? <CatalogStatus /> : <>
      <TitleGrid titles={titles} empty={isTV ? "No shows match these filters." : undefined} />
      <Pagination route={route} query={query} page={page} pages={incomplete ? page : pages} />
    </>}
  </div>;
}
