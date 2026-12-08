import { movieDetails } from "@/lib/catalog";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,10}$/.test(id)) return Response.json({ movie: null }, { status: 404 });
  const result = await movieDetails(Number(id));
  return Response.json(result, { status: result.movie ? 200 : result.source === "unavailable" ? 503 : 404 });
}
