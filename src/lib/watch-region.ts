const countryNames = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });

export function countryName(code: string) {
  return countryNames.of(code);
}

function normalizeCountry(value?: string | null) {
  const code = value?.trim().toUpperCase();
  if (!code || !/^[A-Z]{2}$/.test(code) || code === "ZZ" || !countryName(code)) return null;
  return code;
}

export function viewerCountry(headers: Pick<Headers, "get">) {
  const detected = normalizeCountry(headers.get("x-vercel-ip-country"));
  if (detected || process.env.NODE_ENV !== "development") return detected;
  return normalizeCountry(process.env.WATCH_REGION_DEV_FALLBACK);
}
