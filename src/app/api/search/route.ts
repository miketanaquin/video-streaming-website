import { pageNumber, searchMovies } from "@/lib/catalog";
import { searchCatalog } from "@/lib/catalog-extras";
import { searchTypes } from "@/lib/films";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = (params.get("q") ?? "").trim().slice(0, 100);
  const page = pageNumber(params.get("page") ?? undefined);
  const type = params.get("type");
  if (type !== null) {
    const category = searchTypes.find(option => option === type);
    if (!category) return Response.json({ message: "Unknown search type." }, { status: 400 });
    if (query.length < 2) return Response.json({ results: [], pages: 0, source: "live" });
    const result = await searchCatalog(category, query, page);
    return Response.json(result, { status: result.source === "unavailable" ? 503 : 200 });
  }
  if (query.length < 2) return Response.json({ movies: [], pages: 0, source: "live" });
  const result = await searchMovies(query, page);
  return Response.json(result, { status: result.source === "unavailable" ? 503 : 200 });
}
