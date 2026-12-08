const countryNames = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });

export function countryName(code: string) {
  return countryNames.of(code);
}

function normalizeCountry(value?: string | null) {
  const code = value?.trim().toUpperCase();
  if (!code || !/^[A-Z]{2}$/.test(code) || code === "ZZ" || !countryName(code)) return null;
  return code;
}

function netlifyGeoCountry(value: string | null) {
  if (!value) return null;

  try {
    const geo = JSON.parse(atob(value)) as { country?: { code?: unknown } } | null;
    const code = geo?.country?.code;
    return typeof code === "string" ? normalizeCountry(code) : null;
  } catch {
    return null;
  }
}

export function viewerCountry(headers: Pick<Headers, "get">) {
  const detected = normalizeCountry(headers.get("x-country"))
    ?? netlifyGeoCountry(headers.get("x-nf-geo"))
    ?? normalizeCountry(headers.get("x-vercel-ip-country"));
  if (detected || process.env.NODE_ENV !== "development") return detected;
  return normalizeCountry(process.env.WATCH_REGION_DEV_FALLBACK);
}
