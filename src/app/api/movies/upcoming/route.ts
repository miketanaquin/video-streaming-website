import { upcomingMovies } from "@/lib/catalog";
import { viewerCountry } from "@/lib/watch-region";

export async function GET(request: Request) {
  const requestedRegion = new URL(request.url).searchParams.get("region");
  if (requestedRegion !== null && !/^[a-z]{2}$/i.test(requestedRegion)) {
    return Response.json({ message: "Use a two-letter country code." }, { status: 400 });
  }
  const region = requestedRegion?.toUpperCase() ?? viewerCountry(request.headers);
  const { movies, source } = await upcomingMovies(region ?? undefined);
  return Response.json({ movies, source, region }, {
    status: source === "unavailable" ? 503 : 200,
    headers: requestedRegion === null ? { "Cache-Control": "private, no-store" } : undefined,
  });
}
