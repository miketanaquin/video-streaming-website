"use client";

import { Clapperboard } from "lucide-react";
import { useState } from "react";

export function Artwork({ src, eager = false, className = "" }: { src: string | null; eager?: boolean; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  return <div className={"artwork " + className} aria-hidden="true">
    {src && failed !== src ? (
      // The CDN URL already selects a size appropriate to the layout.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} onError={() => setFailed(src)} />
    ) : <Clapperboard size={36} />}
  </div>;
}
