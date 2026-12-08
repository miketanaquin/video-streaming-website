"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { movieImage } from "@/lib/images";
import type { Episode, Season } from "@/lib/tv";
import { Artwork } from "./artwork";
import { CatalogPicker } from "./catalog-picker";
import { ListPagination } from "./list-pagination";

const episodesPerPage = 12;

export function SeasonEpisodes({ showPath, seasonNumber, seasonName, seasons, episodes }: {
  showPath: string; seasonNumber: number; seasonName: string; seasons: Season[]; episodes: Episode[];
}) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const heading = useRef<HTMLHeadingElement>(null);
  const seasonPath = `${showPath}/season/${seasonNumber}`;
  const seasonOptions = seasons.map(item => ({ value: String(item.season_number), label: item.name }));
  const selected = String(seasonNumber);
  if (!seasonOptions.some(option => option.value === selected)) seasonOptions.push({ value: selected, label: seasonName });
  const shown = episodes.slice((page - 1) * episodesPerPage, page * episodesPerPage);

  return <section className="section detail-section" aria-labelledby="episodes-heading">
    <div className="detail-toolbar">
      <h2 id="episodes-heading" ref={heading} tabIndex={-1}>Episodes</h2>
      {seasonOptions.length > 1 && <CatalogPicker label="Season" options={seasonOptions} value={selected}
        onChange={value => { if (value !== selected) router.push(`${showPath}/season/${value}`); }} />}
    </div>
    {shown.length > 0 ? <ul className="episode-list">{shown.map(episode => <li key={episode.id}>
      <Link href={`${seasonPath}/episode/${episode.episode_number}`} className="compact-card episode-card">
        <Artwork className="episode-thumb" src={movieImage(episode.still_path ?? null)} />
        <span><small>Episode {episode.episode_number}</small><strong>{episode.name}</strong>
          {(episode.runtime || episode.air_date) && <small className="episode-meta">
            {episode.runtime ? <span>{episode.runtime} min</span> : null}
            {episode.air_date && <time dateTime={episode.air_date}>{episode.air_date}</time>}
          </small>}
        </span>
        <ChevronRight size={16} aria-hidden="true" />
      </Link>
    </li>)}</ul> : <p className="muted">No episodes are listed for this season.</p>}
    <ListPagination label="Episode pages" page={page} pages={Math.ceil(episodes.length / episodesPerPage)} onChange={next => {
      setPage(next); heading.current?.focus();
    }} />
  </section>;
}
