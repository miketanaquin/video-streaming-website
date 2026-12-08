"use client";

import { Play, Star } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { genreName, mediaPath, type Movie, type ScreenTitle, type Show } from "@/lib/films";
import { movieImage } from "@/lib/images";
import { Artwork } from "./artwork";
import { SaveTitle } from "./viewer-actions";

export function QuickViewPanel({ initialTitle, closing, navigate }: {
  initialTitle: ScreenTitle; closing: boolean; navigate: () => void;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [pending, setPending] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const path = mediaPath(initialTitle);
  const mediaType = initialTitle.mediaType;

  useEffect(() => {
    if (closing) return;
    const controller = new AbortController();
    async function enrich() {
      try {
        const response = await fetch("/api" + path, { signal: controller.signal });
        if (!response.ok) throw new Error("Details unavailable");
        const result: { movie?: Movie | null; show?: Show | null } = await response.json();
        const details = mediaType === "movie" ? result.movie : result.show;
        if (!details) throw new Error("Details unavailable");
        if (controller.signal.aborted) return;
        setTitle(details);
        setUnavailable(false);
      } catch {
        if (!controller.signal.aborted) setUnavailable(true);
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }
    void enrich();
    return () => controller.abort();
  }, [closing, path, mediaType]);

  const genres = title.genres.map(genreName).filter(Boolean).slice(0, 3).join(" · ");

  return <article className="quick-view">
    <div className="quick-view-art">
      <Artwork src={movieImage(title.backdrop ?? title.poster, "w1280")} eager />
    </div>
    <div className="quick-view-body">
      {genres && <p className="eyebrow">{genres}</p>}
      <h2 id="catalog-dialog-title">{title.title}</h2>
      <div className="film-meta">
        {title.year && <span>{title.year}</span>}{title.mediaType === "movie" && title.runtime && <span>{title.runtime} min</span>}
        {title.rating > 0 && <span className="rated"><Star size={15} fill="currentColor" aria-hidden="true" />{title.rating.toFixed(1)}</span>}
      </div>
      <p className="page-intro">{title.overview || "A synopsis is unavailable for this title."}</p>
      <div className="detail-actions">
        {title.trailer && <Link className="button primary" href={`${path}#trailer`} onNavigate={navigate}>
          <Play size={17} fill="currentColor" /> Go to trailer
        </Link>}
        <SaveTitle title={title} />
        <Link className="button secondary" href={path} onNavigate={navigate}>Full details</Link>
      </div>
      {pending && !title.trailer && <p className="muted trailer-note" role="status">Checking trailer availability…</p>}
      {unavailable && <p className="muted trailer-note" role="status">Some {mediaType === "movie" ? "film" : "show"} details are temporarily unavailable.</p>}
      {!pending && !unavailable && !title.trailer && <p className="muted trailer-note">No trailer available for this title.</p>}
    </div>
  </article>;
}
