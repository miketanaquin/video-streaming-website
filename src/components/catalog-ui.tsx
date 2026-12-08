import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { TitleCard } from "./cards";
import { mediaKey, type ScreenTitle } from "@/lib/films";

export function TitleGrid({ titles, empty = "No films match these filters." }: { titles: ScreenTitle[]; empty?: string }) {
  return titles.length ? <div className="movie-grid">{titles.map(title => <TitleCard key={mediaKey(title)} title={title} />)}</div>
    : <div className="empty"><Search size={29} /><p>{empty}</p></div>;
}

export function CatalogStatus() {
  return <p className="notice" role="status">The TMDB catalog is unavailable right now. Try again in a moment.</p>;
}

export function Pagination({ route, page, pages, query }: {
  route: string; page: number; pages: number; query: Record<string, string>;
}) {
  if (pages <= 1 && page <= 1) return null;
  return <nav className="pagination" aria-label="Results pages">
    {page > 1 && <Link className="button secondary" href={{ pathname: route, query: { ...query, page: page - 1 } }}><ChevronLeft size={17} /> Previous</Link>}
    <span>Page {page}</span>
    {page < pages && <Link className="button secondary" href={{ pathname: route, query: { ...query, page: page + 1 } }}>Next <ChevronRight size={17} /></Link>}
  </nav>;
}
