import { validMediaId } from "@/lib/films";
import { showDetails } from "@/lib/tv";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validMediaId(id)) return Response.json({ show: null }, { status: 404 });
  const { value, source } = await showDetails(Number(id));
  return Response.json({ show: value?.show ?? null, source }, {
    status: source === "unavailable" ? 503 : value ? 200 : 404,
  });
}
