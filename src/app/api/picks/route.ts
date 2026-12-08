import { getPicks } from "@/lib/catalog";
import { limits, moods } from "@/lib/films";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const mood = moods.find(option => String(option.genre) === params.get("mood"));
  const durationParam = params.get("duration");
  const duration = limits.find(option => String(option) === durationParam);
  if (!mood || (durationParam !== null && duration === undefined)) {
    return Response.json({ message: "Choose a valid mood and, if provided, a valid time limit." }, { status: 400 });
  }
  const { movies, source, incomplete } = await getPicks(mood.genre, duration);
  return Response.json({ movies, source, incomplete }, { status: source === "unavailable" ? 503 : 200 });
}
