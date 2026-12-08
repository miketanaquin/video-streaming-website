"use client";

import { ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { mediaPath, searchTypes, type SearchResult, type SearchType } from "@/lib/films";
import { movieImage } from "@/lib/images";
import { Artwork } from "./artwork";

type Results = { results: SearchResult[]; pages: number };
const categories = {
  movie: { label: "Movies", prompt: "Movie title" },
  tv: { label: "Shows", prompt: "Show title" },
  person: { label: "People", prompt: "Person’s name" },
  collection: { label: "Collections", prompt: "Collection name" },
} satisfies Record<SearchType, { label: string; prompt: string }>;

export function SearchPanel({ initialQuery, closing, navigate }: {
  initialQuery: string; closing: boolean; navigate: () => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState<SearchType>("movie");
  const [result, setResult] = useState<Results | null>(null);
  const [page, setPage] = useState(0);
  const [errorPage, setErrorPage] = useState(0);
  const [busy, setBusy] = useState(initialQuery.trim().length >= 2);
  const request = useRef<AbortController>(null);
  const timer = useRef(0);
  const term = query.trim();

  const cancel = useCallback(() => {
    window.clearTimeout(timer.current);
    request.current?.abort();
  }, []);

  const load = useCallback(async (value: string, nextPage: number) => {
    cancel();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setErrorPage(0);
    try {
      const params = new URLSearchParams({ q: value, page: String(nextPage), type });
      const response = await fetch("/api/search?" + params, { signal: controller.signal });
      if (!response.ok) throw new Error("Search unavailable");
      const incoming: Results = await response.json();
      if (controller.signal.aborted) return;
      setResult(previous => ({
        ...incoming,
        results: nextPage === 1 || !previous
          ? incoming.results
          : [...new Map([...previous.results, ...incoming.results].map(item => [mediaPath(item), item])).values()],
      }));
      setPage(nextPage);
    } catch {
      if (!controller.signal.aborted) setErrorPage(nextPage);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }, [cancel, type]);

  useEffect(() => {
    if (!closing && term.length >= 2) timer.current = window.setTimeout(() => void load(term, 1), 250);
    return cancel;
  }, [cancel, closing, load, term]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (term.length >= 2 && !closing) void load(term, 1);
  }

  function reset(nextTerm: string) {
    cancel();
    setResult(null);
    setPage(0);
    setErrorPage(0);
    setBusy(nextTerm.length >= 2);
  }

  function selectCategory(next: SearchType) {
    if (next === type) return;
    reset(term);
    setType(next);
  }

  function onTabKey(event: KeyboardEvent<HTMLDivElement>) {
    const index = searchTypes.indexOf(type);
    const destinations: Record<string, number> = {
      ArrowLeft: (index + searchTypes.length - 1) % searchTypes.length,
      ArrowRight: (index + 1) % searchTypes.length,
      Home: 0,
      End: searchTypes.length - 1,
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    const next = searchTypes[destinations[event.key]];
    selectCategory(next);
    event.currentTarget.querySelector<HTMLButtonElement>(`#search-tab-${next}`)?.focus();
  }

  const prompt = categories[type].prompt;
  return <div className="search-panel">
    <h2 id="catalog-dialog-title">Search the catalog</h2>
    <form role="search" onSubmit={submit}>
      <label className="modal-search-input">
        <Search size={22} aria-hidden="true" />
        <span className="sr-only">{prompt}</span>
        <input type="search" placeholder={prompt} enterKeyHint="search" maxLength={100}
          data-dialog-focus value={query} onChange={event => {
            const next = event.currentTarget.value;
            setQuery(next);
            if (next.trim() === term) return;
            reset(next.trim());
          }} />
      </label>
    </form>
    <div className="search-tabs" role="tablist" aria-label="Search categories" onKeyDown={onTabKey}>
      {searchTypes.map(category => <button key={category} id={`search-tab-${category}`} type="button" role="tab"
        tabIndex={type === category ? 0 : -1} aria-selected={type === category}
        aria-controls="search-category-results" onClick={() => selectCategory(category)}>
        {categories[category].label}
      </button>)}
    </div>
    <div className="search-results" role="tabpanel" id="search-category-results" aria-labelledby={`search-tab-${type}`}>
      <p className="search-status" role="status">
        {term.length < 2 ? "Enter at least two characters." :
          busy ? "Searching…" :
          errorPage ? "Search couldn’t load. Try again." :
          result?.results.length ? `${result.results.length} ${result.results.length === 1 ? "result" : "results"} found` :
          "No results found."}
      </p>
      {result?.results.length ? <ul className="search-result-list">
        {result.results.map(item => <li key={mediaPath(item)}><Link href={mediaPath(item)} onNavigate={navigate} className="search-result">
          <Artwork src={movieImage(item.poster)} />
          <span><strong>{item.title}</strong>{item.subtitle && <small>{item.subtitle}</small>}</span>
          <ChevronRight size={19} aria-hidden="true" />
        </Link></li>)}
      </ul> : null}
      {errorPage ? <button className="button secondary" type="button"
        onClick={() => void load(term, errorPage)}>Retry search</button>
        : result && page < result.pages && <button className="button secondary" type="button" disabled={busy}
          onClick={() => void load(term, page + 1)}>Show more</button>}
    </div>
  </div>;
}
