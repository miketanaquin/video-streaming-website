"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Shuffle, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { genreName, moods, type Movie } from "@/lib/films";
import { movieImage } from "@/lib/images";
import { Artwork } from "./artwork";

export function Picks() {
  const [mood, setMood] = useState<number>(35);
  const [result, setResult] = useState<{ movies: Movie[]; mood: string; incomplete: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const reduced = useReducedMotion();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void findPicks(mood);
  }

  async function findPicks(genre: number) {
    setBusy(true);
    setError(false);
    setResult(null);
    try {
      const response = await fetch(`/api/picks?mood=${genre}`);
      if (!response.ok) throw new Error("Picks unavailable");
      const { movies, incomplete } = await response.json() as { movies: Movie[]; incomplete: boolean };
      setResult({ movies, mood: moods.find(item => item.genre === genre)!.label, incomplete });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  function surprise() {
    const otherMoods = moods.filter(item => item.genre !== mood);
    const { genre } = otherMoods[Math.floor(Math.random() * otherMoods.length)];
    setMood(genre);
    void findPicks(genre);
  }

  return <section id="tonights-pick" className="pick-panel">
    <div className="pick-intro">
      <span className="feature-icon"><Sparkles size={23} /></span>
      <h2>Tonight’s Pick</h2>
      <p>How do you want to feel? Pick a mood and we’ll suggest three movies to match.</p>
    </div>
    <form onSubmit={submit} className="pick-form">
      <fieldset disabled={busy}>
        <legend>I’m in the mood for</legend>
        <div className="choices">{moods.map(item => <label key={item.genre}>
          <input type="radio" name="mood" value={item.genre} checked={mood === item.genre} onChange={() => {
            setMood(item.genre);
            setResult(null);
            setError(false);
          }} />
          <span>{item.label}</span>
        </label>)}</div>
      </fieldset>
      {/* Browser extensions can add fdprocessedid to these buttons before hydration. */}
      <div className="pick-actions">
        <button className="button primary" type="submit" disabled={busy} suppressHydrationWarning><Sparkles size={17} />Find my picks</button>
        <button className="button secondary" type="button" disabled={busy} onClick={surprise} suppressHydrationWarning><Shuffle size={17} />Surprise me</button>
      </div>
    </form>
    <div className="pick-results" aria-live="polite">
      {busy && <p>Finding films…</p>}
      {error && <p>We couldn’t load picks. Try again in a moment.</p>}
      {result?.incomplete && <p>Some recommendations couldn’t load.</p>}
      {result && (result.movies.length ? <><h3>{result.mood} picks</h3><div className="recommendations">{result.movies.map((movie, index) =>
        <motion.div key={movie.id} initial={{ opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : index * 0.08 }}>
          <Link href={"/movie/" + movie.id} className="recommendation">
            <Artwork src={movieImage(movie.poster)} />
            <div><strong>{movie.title}</strong><span>{[movie.year, ...movie.genres.map(genreName).filter(Boolean).slice(0, 2)].filter(Boolean).join(" · ")}</span></div>
          </Link>
        </motion.div>)}</div></> : <p>No films match this mood. Try another one.</p>)}
    </div>
  </section>;
}
