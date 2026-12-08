export type MediaType = "movie" | "tv";
export type MediaRef = { id: number; mediaType: MediaType };

type Title = {
  id: number;
  title: string;
  overview: string;
  year: string;
  poster: string | null;
  backdrop: string | null;
  genres: number[];
  rating: number;
  trailer?: string;
};

export type Movie = Title & { mediaType: "movie"; runtime?: number; collectionId?: number };
export type Show = Title & { mediaType: "tv" };
export type ScreenTitle = Movie | Show;

export const searchTypes = ["movie", "tv", "person", "collection"] as const;
export type SearchType = (typeof searchTypes)[number];
export type SearchResult = {
  id: number;
  mediaType: SearchType;
  title: string;
  poster: string | null;
  subtitle?: string;
};

export function mediaPath({ mediaType, id }: { mediaType: SearchType; id: number }) {
  return `/${mediaType}/${id}`;
}

export function mediaKey({ mediaType, id }: MediaRef) {
  return `${mediaType}:${id}`;
}

export function validMediaId(value: string) {
  return /^\d{1,10}$/.test(value) && Number(value) > 0;
}

export const genres = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
  18: "Drama", 10751: "Family", 14: "Fantasy", 27: "Horror", 9648: "Mystery",
  10749: "Romance", 878: "Sci-fi", 53: "Thriller",
};

export function genreName(id: number) {
  return genres[id as keyof typeof genres];
}

export const moods = [
  { label: "Lighthearted", genre: 35 },
  { label: "Thrilling", genre: 53 },
  { label: "Adventurous", genre: 12 },
  { label: "Romantic", genre: 10749 },
  { label: "Spooky", genre: 27 },
  { label: "Out of this world", genre: 878 },
] as const;

export const limits = [90, 120, 150] as const;
