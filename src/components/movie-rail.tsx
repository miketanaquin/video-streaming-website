"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export function MovieRail({ title, sectionId, status, children, browse }: {
  title: string; sectionId: string; status?: ReactNode; children: ReactNode;
  browse?: { href: string; label: string };
}) {
  const rail = useRef<HTMLDivElement>(null);
  const id = useId();
  const [directions, setDirections] = useState({ previous: false, next: false });

  useEffect(() => {
    const track = rail.current;
    if (!track) return;
    const update = () => setDirections({
      previous: track.scrollLeft > 2,
      next: track.scrollLeft + track.clientWidth < track.scrollWidth - 2,
    });
    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", update);
    };
  }, [children]);

  function move(direction: number) {
    const track = rail.current;
    const first = track?.children[0] as HTMLElement | undefined;
    if (!track || !first) return;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = first.offsetWidth + gap;
    const count = Math.max(1, Math.floor((track.clientWidth + gap) / step));
    track.scrollBy({ left: direction * step * count, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  const hasOverflow = directions.previous || directions.next;
  return <section className="section" id={sectionId} aria-labelledby={id + "-title"}>
    <div className="section-heading">
      <h2 id={id + "-title"}>{title}</h2>
      {browse && <Link href={browse.href}>{browse.label} <ChevronRight size={16} aria-hidden="true" /></Link>}
    </div>
    {status}
    {children ? <div className="rail-track">
      {hasOverflow && <button type="button" className="rail-button rail-previous" aria-controls={id}
        aria-label={`Previous titles in ${title}`} aria-disabled={!directions.previous}
        onClick={() => directions.previous && move(-1)}><ChevronLeft size={19} /></button>}
      <div id={id} className="poster-row" ref={rail}>{children}</div>
      {hasOverflow && <button type="button" className="rail-button rail-next" aria-controls={id}
        aria-label={`Next titles in ${title}`} aria-disabled={!directions.next}
        onClick={() => directions.next && move(1)}><ChevronRight size={19} /></button>}
    </div> : !status && <p className="muted">No titles are available right now.</p>}
  </section>;
}
