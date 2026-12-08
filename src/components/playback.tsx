"use client";

import { ExternalLink, Play, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

function YouTubeFrame({ id, title }: { id: string; title: string }) {
  return <iframe title={title} src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
    allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
    allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />;
}

function TrailerVideo({ id, title }: { id: string; title: string }) {
  return <>
    <div className="screen"><YouTubeFrame id={id} title={title + " trailer"} /></div>
    <a className="external-text" href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">Open on YouTube <ExternalLink size={15} /></a>
  </>;
}

export function Trailer({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return <div id="trailer" className="title-trailer">
    <div className="detail-actions">
      <button ref={trigger} className="button primary" type="button" aria-expanded={open} aria-controls="trailer-player"
        onClick={() => setOpen(!open)}>
        {open ? <X size={17} /> : <Play size={17} fill="currentColor" />} {open ? "Close trailer" : "Watch Trailer"}
      </button>
      {children}
    </div>
    <div id="trailer-player" hidden={!open} className="trailer-player" role="region" aria-label={`${title} trailer`}
      onKeyDown={event => { if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); } }}>
      {open && <TrailerVideo id={id} title={title} />}
    </div>
  </div>;
}
