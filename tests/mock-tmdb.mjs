import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const movies = [
  { id: 693134, title: "Dune: Part Two", release_date: "2024-02-28", genre_ids: [12, 878], runtime: 167, trailer: "Way9Dexny3w" },
  { id: 157336, title: "Interstellar", release_date: "2014-11-05", genre_ids: [12, 18, 878], runtime: 169 },
  { id: 872585, title: "Oppenheimer", release_date: "2023-07-19", genre_ids: [18], runtime: 180 },
  { id: 348, title: "Alien", release_date: "1979-05-25", genre_ids: [27, 878], runtime: 117 },
  { id: 120467, title: "The Grand Budapest Hotel", release_date: "2014-02-26", genre_ids: [35, 18], runtime: 100 },
  { id: 324857, title: "Spider-Man: Into the Spider-Verse", release_date: "2018-12-06", genre_ids: [35, 16], runtime: 117 },
  { id: 10193, title: "Toy Story 3", release_date: "2010-06-16", genre_ids: [35, 16], runtime: 103 },
  { id: 496243, title: "Parasite", release_date: "2019-05-30", genre_ids: [53, 18], runtime: 133 },
  { id: 546554, title: "Knives Out", release_date: "2019-11-27", genre_ids: [53, 35], runtime: 131 },
];
const shows = [
  { id: 693134, name: "Dune: Prophecy", first_air_date: "2024-11-17", genre_ids: [10765], vote_average: 7.5, status: "Returning Series" },
  { id: 200002, name: "Dune: Legacy", first_air_date: "2025-01-01", genre_ids: [10765] },
];
const upcoming = [
  { id: 800002, title: "Fixture Default Upcoming", release_date: "2099-01-15" },
  { id: 800003, title: "Fixture Philippine Upcoming", release_date: "2099-02-15" },
];
const weeklyShows = [shows[0], ...Array.from({ length: 6 }, (_, index) => ({
  id: 200100 + index, name: `Fixture trending show ${index + 1}`, first_air_date: "2024-11-17", genre_ids: [10765],
}))];
const person = { id: 901, name: "Dune Director", known_for_department: "Directing",
  biography: "A biography from TMDB. " + "The director worked across movies and television. ".repeat(12) + "They continue to make films." };
const collection = { id: 902, name: "Dune Collection", overview: "Related films.", parts: movies.slice(0, 2) };
const seasons = [
  { id: 1000, name: "Specials", season_number: 0, episode_count: 0 },
  { id: 1001, name: "Season 1", season_number: 1, episode_count: 13 },
];
const episode = { id: 1101, name: "The Hidden Hand", episode_number: 1, air_date: "2024-11-17", runtime: 66,
  overview: "The episode synopsis." };
const episodes = [episode, ...Array.from({ length: 12 }, (_, index) => ({
  id: 1102 + index, name: `Fixture episode ${index + 2}`, episode_number: index + 2,
}))];
const credits = { cast: [{ id: 903, name: "Dune Performer", character: "Lead", profile_path: "/performer.jpg" },
  { id: 904, name: "Fixture actor 1", profile_path: "/k7rP0YqnZfOy2UUDHfAsretHBnk.jpg" },
  { id: 905, name: "Fixture actor 2", profile_path: "/bEA15zMnkcXlRroYjKrFUWiiK7y.jpg" },
  ...Array.from({ length: 4 }, (_, index) => ({ id: 906 + index, name: `Fixture actor ${index + 3}` }))],
  crew: [{ id: person.id, name: person.name, job: "Director" }] };
const availability = (media, id) => ({
  link: `https://www.themoviedb.org/${media}/${id}/watch?locale=PH`,
  flatrate: [{ provider_id: 1, provider_name: "Fixture Streaming", logo_path: "/streaming.png" }],
  rent: [{ provider_id: 2, provider_name: "Fixture Rental" }],
  buy: [{ provider_id: 3, provider_name: "Fixture Purchase" }],
});

const unavailable = () => Response.json({}, { status: 503 });
const missing = () => Response.json({}, { status: 404 });
function listing(results, totalPages = results.length ? 1 : 0) {
  return Response.json({ results, total_pages: totalPages });
}

// A changed fixture must bypass Next.js fetch cache entries from earlier test builds.
const fixtureVersion = createHash("sha256").update(readFileSync(new URL(import.meta.url))).digest("hex");
process.env.TMDB_ACCESS_TOKEN = "playwright-fixture-" + fixtureVersion;
const realFetch = globalThis.fetch;
globalThis.fetch = (input, options) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.origin !== "https://api.themoviedb.org") return realFetch(input, options);
  const params = url.searchParams;
  const path = url.pathname;

  if (url.pathname === "/3/trending/movie/week") return Promise.resolve(listing(movies.slice(0, 7)));
  if (path === "/3/trending/tv/week") return Promise.resolve(listing(weeklyShows));
  if (path === "/3/movie/top_rated") return Promise.resolve(listing([
    movies[1], movies[1], movies[0],
    ...Array.from({ length: 12 }, (_, index) => ({ id: 810000 + index, title: `Fixture top-rated movie ${index + 1}` })),
  ]));
  if (path === "/3/movie/upcoming") {
    const region = params.get("region");
    if (region === "CA") return Promise.resolve(unavailable());
    if (region === "US") return Promise.resolve(listing([]));
    return Promise.resolve(listing(region === "PH" ? [upcoming[1], upcoming[1]] : [upcoming[0]]));
  }
  if (path === "/3/genre/tv/list") return Promise.resolve(Response.json({ genres: [{ id: 10765, name: "Sci-Fi & Fantasy" }] }));
  if (path === "/3/search/tv" || path === "/3/discover/tv") {
    const query = params.get("query")?.toLowerCase();
    const year = params.get("first_air_date_year");
    const genre = params.get("with_genres");
    const list = shows.filter(show => (!query || show.name.toLowerCase().includes(query)) &&
      (!year || show.first_air_date.startsWith(year)) && (!genre || show.genre_ids.includes(Number(genre))));
    const index = Number(params.get("page") ?? 1) - 1;
    return Promise.resolve(listing(list.slice(index, index + 1), list.length));
  }
  if (path === "/3/search/person" || path === "/3/search/collection") {
    const entity = path.endsWith("person") ? person : collection;
    const match = entity.name.toLowerCase().includes(params.get("query").toLowerCase());
    return Promise.resolve(listing(match ? [entity] : []));
  }
  if (path === `/3/person/${person.id}`) return Promise.resolve(Response.json({ ...person, combined_credits: {
    cast: [{ ...shows[0], media_type: "tv" }], crew: movies.map(movie => ({ ...movie, media_type: "movie" })),
  } }));
  if (path === `/3/collection/${collection.id}`) return Promise.resolve(Response.json(collection));
  const episodeMatch = path.match(/^\/3\/tv\/693134\/season\/1\/episode\/(\d+)$/);
  if (episodeMatch) {
    const match = episodes.find(item => item.episode_number === Number(episodeMatch[1]));
    return Promise.resolve(match ? Response.json(match) : missing());
  }
  if (path === "/3/tv/693134/season/1") return Promise.resolve(Response.json({ ...seasons[1], episodes }));
  if (path === "/3/tv/693134/season/0") return Promise.resolve(Response.json({ ...seasons[0], episodes: [] }));
  if (path === "/3/tv/693134") return Promise.resolve(Response.json({ ...shows[0], seasons,
    genres: [{ id: 10765, name: "Sci-Fi & Fantasy" }], videos: { results: [{ site: "YouTube", type: "Trailer", key: "Way9Dexny3w" }] } }));
  if (path === "/3/tv/200002") return Promise.resolve(Response.json(shows[1]));
  if (/^\/3\/(movie|tv)\/693134\/(aggregate_)?credits$/.test(path)) return Promise.resolve(Response.json(credits));
  if (path === "/3/movie/693134/reviews") return Promise.resolve(listing([
    { id: "review-1", author: "Fixture Reviewer", content: "A review from TMDB." },
    { id: "review-2", author: "Detailed Reviewer", created_at: "2024-03-01T14:00:00Z", author_details: { rating: 8.5 },
      content: "An engaging review of the movie. ".repeat(12) + "\n\nThis is the final paragraph of the longer review." },
    { id: "review-3", author: "Another Reviewer", content: "https://example.com/" + "long-path".repeat(55) },
    { id: "review-4", author: "Fourth Reviewer", content: "A fourth review with its own text. ".repeat(10) },
    { id: "review-5", author: "Fifth Reviewer", content: "A fifth review." },
  ]));
  if (path === "/3/movie/157336/reviews") return Promise.resolve(listing([
    { id: "review-6", author: "Solo Reviewer", content: "The only review for this movie." },
  ]));
  if (path === "/3/movie/693134/recommendations") return Promise.resolve(listing([movies[1]]));
  const watch = path.match(/^\/3\/(movie|tv)\/(\d+)\/watch\/providers$/);
  if (watch) {
    if (watch[2] === "348") return Promise.resolve(unavailable());
    if (watch[2] === "157336") return Promise.resolve(Response.json({ results: {} }));
    return Promise.resolve(Response.json({ results: { PH: availability(watch[1], watch[2]) } }));
  }
  if (url.pathname === "/3/search/movie") {
    const query = params.get("query").toLowerCase();
    return Promise.resolve(query === "tmdb unavailable" ? unavailable() :
      listing(movies.filter(movie => movie.title.toLowerCase().includes(query))));
  }
  if (url.pathname === "/3/discover/movie") {
    const genre = params.get("with_genres");
    const year = params.get("primary_release_year");
    const duration = params.get("with_runtime.lte");
    const from = params.get("primary_release_date.gte");
    const through = params.get("primary_release_date.lte");
    if (from || through) {
      if (!from || !through || (Date.parse(through) - Date.parse(from)) / 86400000 !== 89) return Promise.resolve(unavailable());
      const newRelease = { id: 800001, title: "Fixture Recent Release", release_date: from, genre_ids: [18] };
      return Promise.resolve(listing([newRelease, newRelease]));
    }
    if (year === "2001") {
      return Promise.resolve(params.get("page") === "2" ? unavailable() :
        listing([{ ...movies[0], title: "TMDB page one movie", release_date: "2001-01-01" }], 3));
    }
    if (year === "2002" || (genre === "12" && duration === "150")) return Promise.resolve(unavailable());
    return Promise.resolve(listing(movies.filter(movie =>
      (!genre || movie.genre_ids.includes(Number(genre))) &&
      (!year || movie.release_date.startsWith(year)) &&
      (!duration || movie.runtime <= Number(duration)))));
  }
  const id = Number(path.match(/^\/3\/movie\/(\d+)$/)?.[1]);
  if (id === 546554 || id === 999999) return Promise.resolve(unavailable());
  const movie = [...movies, ...upcoming].find(item => item.id === id);
  if (!movie) return Promise.resolve(missing());
  const results = movie.trailer ? [{ site: "YouTube", type: "Trailer", key: movie.trailer, official: true }] : [];
  return Promise.resolve(Response.json({
    ...movie, videos: { results },
    belongs_to_collection: collection.parts.some(part => part.id === id) ? { id: collection.id } : null,
  }));
};

