"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Search } from "lucide-react";
import { flushSync } from "react-dom";
import { useCatalogOverlays } from "./catalog-actions";

const links = [
  { href: "/", label: "Home" },
  { href: "/movies", label: "Movies" },
  { href: "/shows", label: "Shows" },
];

export function Header() {
  const path = usePathname();
  const { openSearch } = useCatalogOverlays();
  return <header className="site-header">
    <div className="site-header-inner">
      <Link href="/" className="brand" aria-label="MiloCinema home">
        <Image src="/brand/horizontal-dark.svg" width={176} height={42} alt="MiloCinema" priority />
      </Link>
      <nav aria-label="Main navigation">
        {links.map(({ href, label }) => {
          const section = (href === "/movies" && path.startsWith("/movie/")) ||
            (href === "/shows" && path.startsWith("/tv/"));
          return <Link key={href} href={href} aria-current={path === href ? "page" : section ? "location" : undefined}><span>{label}</span></Link>;
        })}
      </nav>
      <div className="header-actions">
        <button id="catalog-search-trigger" type="button" className="icon-link" aria-label="Search" aria-haspopup="dialog"
          onClick={event => {
            const trigger = event.currentTarget;
            flushSync(() => openSearch(trigger));
          }}><Search size={21} /></button>
        <Link href="/my-list" className="list-link" aria-current={path === "/my-list" ? "page" : undefined}><Bookmark size={17} /><span>My List</span></Link>
      </div>
    </div>
  </header>;
}
