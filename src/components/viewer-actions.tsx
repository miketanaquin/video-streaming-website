"use client";

import { Bookmark, Check, Clapperboard, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { mediaKey, mediaPath, type MediaRef, type ScreenTitle } from "@/lib/films";
import { removeTitle, toggleTitle, useSavedTitles } from "@/lib/viewer";
import { TitleCard } from "./cards";

export function SaveTitle({ title, compact = false }: { title: ScreenTitle; compact?: boolean }) {
  const saved = useSavedTitles().some(entry => mediaKey(entry) === mediaKey(title));
  const [error, setError] = useState(false);
  return <div>
    <button className={compact ? "button remove-button" : "button secondary"} type="button"
      aria-label={saved ? "Remove " + title.title + " from My List" : "Add " + title.title + " to My List"}
      aria-pressed={saved} onClick={() => setError(!toggleTitle(title))}>
      {compact ? <X size={17} /> : saved ? <Check size={18} /> : <Bookmark size={18} />}
      {!compact && (saved ? "Saved to My List" : "My List")}
    </button>
    {error && <p role="status">This browser couldn’t update My List.</p>}
  </div>;
}

export function SavedTitles() {
  const entries = useSavedTitles();
  return entries.length ? <div className="movie-grid">{entries.map(entry => <SavedTitle key={mediaKey(entry)} entry={entry} />)}</div>
    : <div className="empty"><Clapperboard size={30} /><h2>Your list is empty</h2>
      <p>Save movies and shows to find them here next time.</p>
      <Link className="button primary" href="/movies">Browse movies</Link>
      <Link className="button secondary" href="/shows">Browse shows</Link>
    </div>;
}

function SavedTitle({ entry: { id, mediaType } }: { entry: MediaRef }) {
  const [title, setTitle] = useState<ScreenTitle | null>(null);
  const [status, setStatus] = useState<"loading" | "missing" | "unavailable">("loading");
  const [attempt, setAttempt] = useState(0);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api" + mediaPath({ id, mediaType }), { signal: controller.signal });
        if (response.status === 404) {
          if (!controller.signal.aborted) setStatus("missing");
          return;
        }
        if (!response.ok) throw new Error("Saved title unavailable");
        const result: { movie?: ScreenTitle; show?: ScreenTitle } = await response.json();
        const item = mediaType === "movie" ? result.movie : result.show;
        if (!item) throw new Error("Saved title missing from response");
        if (!controller.signal.aborted) setTitle(item);
      } catch {
        if (!controller.signal.aborted) setStatus("unavailable");
      }
    }
    void load();
    return () => controller.abort();
  }, [id, mediaType, attempt]);

  const noun = mediaType === "movie" ? "movie" : "show";
  if (title) return <div className="saved-card"><TitleCard title={title} /><SaveTitle title={title} compact /></div>;
  if (status === "loading") return <p className="muted" role="status">Loading saved {noun}…</p>;

  return <div className="empty">
    <p role="status">{status === "missing" ? `This saved ${noun} is no longer available.` : `This saved ${noun} couldn’t load.`}</p>
    {status === "unavailable" && <button className="button secondary" type="button" onClick={() => {
      setStatus("loading");
      setAttempt(previous => previous + 1);
    }}>Retry</button>}
    <button className="button secondary" type="button" onClick={() => setStorageError(!removeTitle({ id, mediaType }))}>Remove from My List</button>
    {storageError && <p role="status">This browser couldn’t update My List.</p>}
  </div>;
}
