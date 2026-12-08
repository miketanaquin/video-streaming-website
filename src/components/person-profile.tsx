"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { mediaKey, mediaPath, type ScreenTitle } from "@/lib/films";
import { movieImage } from "@/lib/images";
import { Artwork } from "./artwork";
import { ListPagination } from "./list-pagination";

const creditTypes = [{ label: "All", value: "all" }, { label: "Movies", value: "movie" }, { label: "Shows", value: "tv" }] as const;
const creditsPerPage = 8;

export function Biography({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const normalized = text.replace(/\s+/g, " ").trim();
  const long = normalized.length > 420 || text.split("\n").length > 5;
  const short = normalized.length > 420 ? normalized.slice(0, 420).replace(/\s+\S*$/, "") + "…" : normalized;
  return <div className="biography">
    <p className="page-intro review-text" id="person-biography">{expanded || !long ? text : short}</p>
    {long && <button className="text-button" type="button" aria-expanded={expanded} aria-controls="person-biography"
      onClick={() => setExpanded(!expanded)}>{expanded ? "Show less" : "Read more"}</button>}
  </div>;
}

export function Filmography({ credits }: { credits: ScreenTitle[] }) {
  const [type, setType] = useState<(typeof creditTypes)[number]["value"]>("all");
  const [page, setPage] = useState(1);
  const heading = useRef<HTMLHeadingElement>(null);
  const titles = type === "all" ? credits : credits.filter(title => title.mediaType === type);
  const shown = titles.slice((page - 1) * creditsPerPage, page * creditsPerPage);

  return <section className="section detail-section" aria-labelledby="filmography-heading">
    <div className="detail-toolbar">
      <h2 id="filmography-heading" tabIndex={-1} ref={heading}>Movie and TV credits</h2>
      {credits.length > 0 && <div className="segmented" role="group" aria-label="Filmography type">
        {creditTypes.map(({ label, value }) => <button key={value} type="button" aria-pressed={type === value}
          onClick={() => { setType(value); setPage(1); }}>{label}</button>)}
      </div>}
    </div>
    {shown.length > 0 ? <ul className="filmography-list">{shown.map(title => <li key={mediaKey(title)}>
      <Link href={mediaPath(title)} className="compact-card">
        <Artwork className="credit-poster" src={movieImage(title.poster, "w185")} />
        <span><strong>{title.title}</strong><small>{[title.year, title.mediaType === "tv" ? "Show" : "Movie"].filter(Boolean).join(" · ")}</small></span>
        <ChevronRight size={16} aria-hidden="true" />
      </Link>
    </li>)}</ul> : <p className="muted" role="status">No {type === "all" ? "credits" : type === "movie" ? "movies" : "shows"} are listed.</p>}
    <ListPagination label="Filmography pages" page={page} pages={Math.ceil(titles.length / creditsPerPage)} onChange={next => {
      setPage(next); heading.current?.focus();
    }} />
  </section>;
}
