"use client";

import Link from "next/link";
import { Info, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { genreName, type Movie } from "@/lib/films";
import { movieImage } from "@/lib/images";
import { Artwork } from "./artwork";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(update: () => void) {
  const preference = window.matchMedia(reducedMotionQuery);
  preference.addEventListener("change", update);
  return () => preference.removeEventListener("change", update);
}

export function Hero({ movies }: { movies: Movie[] }) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const reduced = useSyncExternalStore(subscribeToMotionPreference, () => window.matchMedia(reducedMotionQuery).matches, () => true);
  const rotating = movies.length > 1 && !reduced && !hovered && !focused && visible;
  const active = slideIndex % (movies.length || 1);
  const movie = movies[active];
  const next = movies.length > 1 ? movies[(active + 1) % movies.length] : null;
  const nextArt = next ? movieImage(next.backdrop ?? next.poster, "w1280") : null;
  useEffect(() => {
    if (!nextArt) return;
    const image = new Image();
    image.fetchPriority = "low";
    image.src = nextArt;
  }, [nextArt]);

  useEffect(() => {
    const updateVisibility = () => setVisible(!document.hidden);
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(() => setSlideIndex((active + 1) % movies.length), 7000);
    return () => window.clearTimeout(timer);
  }, [active, movies.length, rotating]);

  if (!movie) return null;
  const fade = reduced ? 0 : 0.36;
  return <>
    <section className="hero" aria-label="Featured movies" aria-roledescription="carousel"
      onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={() => setHovered(false)} onFocus={() => setFocused(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <AnimatePresence initial={false}>
        <motion.div className="hero-image" key={movie.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: fade, ease: "easeIn" } }} transition={{ duration: fade, ease: "easeOut" }}>
          <Artwork src={movieImage(movie.backdrop ?? movie.poster, "w1280")} eager />
        </motion.div>
      </AnimatePresence>
      <div className="hero-shade" />
      <div className="shell hero-inner">
        <div className="hero-copy">
          <div className="eyebrow"><span className="accent-line" /> Featured film</div>
          <AnimatePresence initial={false}>
            <motion.div className="hero-title-content" key={movie.id} initial={{ opacity: 0, y: reduced ? 0 : 7 }}
              animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.22, ease: [0.2, 0.7, 0.3, 1] }}>
              <h1>{movie.title}</h1>
              <p className="hero-meta">{[movie.year, ...movie.genres.map(genreName).filter(Boolean).slice(0, 2)].filter(Boolean).join("  ·  ")}</p>
              <p className="hero-summary">{movie.overview}</p>
            </motion.div>
          </AnimatePresence>
          <div className="hero-actions">
            <Link className="button primary" href={"/movie/" + movie.id}><Info size={19} /> Film details</Link>
            <Link className="button secondary" href="#tonights-pick"><Sparkles size={17} /> Tonight’s Pick</Link>
          </div>
        </div>
        {movies.length > 1 && <div className="hero-bottom" role="group" aria-label="Featured slide controls">
          {movies.map((item, index) => <button type="button" className="hero-dot" key={item.id}
            aria-label={`Show ${item.title}, slide ${index + 1} of ${movies.length}`}
            aria-current={index === active ? "true" : undefined} onClick={() => setSlideIndex(index)} />)}
        </div>}
      </div>
    </section>
  </>;
}
