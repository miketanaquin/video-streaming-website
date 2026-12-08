"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { useRef } from "react";
import { mediaPath, type ScreenTitle } from "@/lib/films";
import { movieImage } from "@/lib/images";
import { Artwork } from "./artwork";
import { useCatalogOverlays } from "./catalog-actions";

export function TitleCard({ title, rank }: {
  title: ScreenTitle; rank?: number;
}) {
  const trigger = useRef<HTMLAnchorElement>(null);
  const { openQuickView } = useCatalogOverlays();
  return <div className={rank === undefined ? "movie-tile" : "movie-tile ranked-movie"}>
    <Link ref={trigger} href={mediaPath(title)} className="movie-card" aria-haspopup="dialog" prefetch={false} onNavigate={event => {
      if (!trigger.current) return;
      event.preventDefault();
      openQuickView(title, trigger.current);
    }}>
      {rank !== undefined && <span className="sr-only">Rank {rank}: </span>}
      <div className="poster">
        <Artwork src={movieImage(title.poster)} />
        {rank !== undefined && <span className="movie-rank" aria-hidden="true">{rank}</span>}
        {title.rating > 0 && <span className="rating"><Star size={12} fill="currentColor" />{title.rating.toFixed(1)}</span>}
      </div>
      <strong>{title.title}</strong>
      {title.year && <span>{title.year}</span>}
    </Link>
  </div>;
}
