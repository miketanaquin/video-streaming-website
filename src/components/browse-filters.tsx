"use client";

import { SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { CatalogPicker } from "./catalog-picker";

export function BrowseFilters({ heading, route, page, genres, applied, yearLabel }: {
  heading: string; route: string; page: number; genres: { value: string; label: string }[] | null;
  applied: { genre: string; year: string }; yearLabel: string;
}) {
  const [openFor, setOpenFor] = useState<string | null>(null);
  const [genre, setGenre] = useState(applied.genre);
  const [year, setYear] = useState(applied.year);
  const filterKey = `${route}:${applied.genre}:${applied.year}:${page}`;
  const open = openFor === filterKey;
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const genreLabel = genres?.find(option => option.value === applied.genre)?.label ?? `Genre ${applied.genre}`;
  const chips = [
    { key: "genre", value: applied.genre, label: genreLabel, href: url("", applied.year) },
    { key: "year", value: applied.year, label: applied.year, href: url(applied.genre, "") },
  ].filter(chip => chip.value);

  function url(nextGenre: string, nextYear: string) {
    const query = new URLSearchParams();
    if (nextGenre) query.set("genre", nextGenre);
    if (nextYear) query.set("year", nextYear);
    return query.size ? `${route}?${query}` : route;
  }

  function close() {
    setOpenFor(null);
    trigger.current?.focus({ preventScroll: true });
  }

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    close();
    router.push(url(genre, year), { scroll: false });
  }

  return <div className="browse-toolbar">
    <div className="browse-heading">
      <h1>{heading}</h1>
      <button type="button" ref={trigger} className="button secondary" aria-expanded={open} aria-controls={id}
        onClick={() => {
          if (open) close();
          else { setGenre(applied.genre); setYear(applied.year); setOpenFor(filterKey); }
        }}><SlidersHorizontal size={17} aria-hidden="true" />Filters</button>
    </div>
    {chips.length > 0 && !open && <ul className="filter-chips" aria-label="Active filters">{chips.map(chip =>
      <li key={chip.key}><Link href={chip.href} scroll={false} aria-label={`Remove ${chip.label} filter`}>
        {chip.label}<X size={14} aria-hidden="true" />
      </Link></li>)}
    </ul>}
    <form id={id} hidden={!open} className="filter-form" aria-label={`${heading} filters`} onSubmit={apply}
      onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); close(); } }}>
      {genres && <div className="filter-field">
        <span>Genre</span><CatalogPicker label="Genre" options={genres} value={genre} onChange={setGenre} />
      </div>}
      <div className="filter-field">
        <label htmlFor={`${id}-year`}>{yearLabel}</label>
        <input id={`${id}-year`} type="text" inputMode="numeric" pattern="[0-9]{4}" maxLength={4}
          placeholder="Any year" value={year} onChange={event => setYear(event.currentTarget.value)} />
      </div>
      <div className="filter-actions">
        <button className="button primary" type="submit">Apply filters</button>
        {(genre || year || chips.length > 0) && <button className="button secondary" type="button" onClick={() => {
          setGenre(""); setYear(""); close(); router.push(route, { scroll: false });
        }}>Clear filters</button>}
      </div>
    </form>
  </div>;
}
