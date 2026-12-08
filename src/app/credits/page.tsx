import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = { title: "Credits" };

export default function Credits() {
  return <div className="shell interior credits-page">
    <h1>Credits</h1>
    <section>
      <h2>Movie and TV catalog</h2>
      <a href="https://www.themoviedb.org"><Image width={64} height={64} src="/brand/tmdb.svg" alt="The Movie Database" /></a>
      <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    </section>
    <section>
      <h2>Watch availability</h2>
      <p>Streaming, rental, and purchase availability is provided by <a href="https://www.justwatch.com/">JustWatch</a> through TMDB.</p>
    </section>
  </div>;
}
