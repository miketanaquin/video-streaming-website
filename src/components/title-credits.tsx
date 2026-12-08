"use client";

import Link from "next/link";
import { useState } from "react";
import type { Credit } from "@/lib/catalog-extras";
import { movieImage } from "@/lib/images";
import { Artwork } from "./artwork";

const groups = [{ key: "cast", label: "Cast" }, { key: "crew", label: "Crew" }] as const;
const previewSize = 6;

export function TitleCredits({ cast, crew }: { cast: Credit[]; crew: Credit[] }) {
  const [group, setGroup] = useState<"cast" | "crew">(cast.length ? "cast" : "crew");
  const [expanded, setExpanded] = useState(false);
  const credits = { cast, crew };
  const people = credits[group];
  return <div className="title-credits">
    {cast.length > 0 && crew.length > 0 && <div className="credit-switch" role="group" aria-label="Credit type">
      {groups.map(({ key, label }) => <button key={key} type="button" aria-pressed={group === key} onClick={() => {
        setGroup(key); setExpanded(false);
      }}>{label}</button>)}
    </div>}
    <ul id="title-credit-list" className="credit-people">
      {(expanded ? people : people.slice(0, previewSize)).map(person => <li key={person.id}>
        <Link href={`/person/${person.id}`} className="credit-person">
          <Artwork className="credit-photo" src={movieImage(person.photo, "w185")} />
          <span><strong>{person.name}</strong>{person.role && <small>{person.role}</small>}</span>
        </Link>
      </li>)}
    </ul>
    {people.length > previewSize && <button type="button" className="text-button" aria-expanded={expanded}
      aria-controls="title-credit-list" onClick={() => setExpanded(!expanded)}>{expanded ? "Show less" : `Show all ${people.length}`}</button>}
  </div>;
}
