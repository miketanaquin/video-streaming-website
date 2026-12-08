export function movieImage(path: string | null, size: "w185" | "w500" | "w1280" = "w500") {
  return path && /^\/[\w.-]+$/.test(path) ? "https://image.tmdb.org/t/p/" + size + path : null;
}
