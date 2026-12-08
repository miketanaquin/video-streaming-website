import type { ProviderGroups } from "@/lib/catalog-extras";
import { movieImage } from "@/lib/images";
import { Artwork } from "./artwork";

const categories = [
  ["flatrate", "Streaming"], ["rent", "Rent"], ["buy", "Buy"], ["free", "Free"], ["ads", "With ads"],
] as const;

function availabilityLink(value?: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && ["themoviedb.org", "www.themoviedb.org"].includes(url.hostname) ? url.href : null;
  } catch { return null; }
}

export function WhereToWatch({ country, listings }: { country?: string; listings?: ProviderGroups | null }) {
  const groups = categories.flatMap(([key, label]) => {
    const options = listings?.[key];
    return options?.length ? [{ label, options }] : [];
  });
  const link = groups.length ? availabilityLink(listings?.link) : null;
  const emptyMessage = country === "Philippines" ? "No watch options are listed for the Philippines."
    : "No watch options are listed for this country.";
  return <section className="section detail-section watch-options" aria-labelledby="watch-heading">
    <div className="watch-heading">
      <h2 id="watch-heading">Where to Watch</h2>
      {country && <p className="muted">{country}</p>}
    </div>
    {!country && <p className="muted">Your country couldn’t be detected.</p>}
    {listings === null && <p className="muted">Watch availability couldn’t load.</p>}
    {country && listings !== null && !groups.length && <p className="muted">{emptyMessage}</p>}
    {groups.length > 0 && <div className="watch-groups">{groups.map(({ label, options }) => <div key={label}>
      <h3>{label}</h3>
      <ul className="provider-list">{options.map(provider => <li key={provider.provider_id}>
        {provider.logo_path && <Artwork src={movieImage(provider.logo_path, "w185")} />}{provider.provider_name}
      </li>)}</ul>
    </div>)}</div>}
    {link && <a className="external-text" href={link} target="_blank" rel="noopener">See watch options on TMDB</a>}
    <p className="watch-attribution muted">Availability data from <a href="https://www.justwatch.com/" target="_blank" rel="noopener">JustWatch</a>.</p>
  </section>;
}
