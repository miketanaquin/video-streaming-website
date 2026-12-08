# MiloCinema

A public movie and TV discovery project for **milocinema.com**. Listings, details, credits, reviews, and trailer links come from TMDB. Where to Watch uses JustWatch availability data supplied through TMDB.

## Run locally

Use Node.js 20.9 or newer. Copy `.env.example` to `.env.local` and set `TMDB_ACCESS_TOKEN` to your TMDB API Read Access Token. Then run:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The token stays on the server. The catalog displays an unavailable message if TMDB cannot be reached or the token is missing or invalid. Restart the dev server after updating the token.

Where to Watch and Upcoming use the visitor's country from Netlify or Vercel. On localhost, set `WATCH_REGION_DEV_FALLBACK=PH` in `.env.local` to preview Philippine listings, or use another two-letter country code. Restart `npm run dev` after changing it.

## Check and deploy

```sh
npm run lint
npm run typecheck
npm run build
npx playwright install chromium webkit
npm test
```

Playwright starts its own server with test-only TMDB responses. `PLAYWRIGHT_CHANNEL=chrome` can use installed Chrome in place of the bundled Chromium.

For Vercel, set `TMDB_ACCESS_TOKEN` in preview and production, then build and verify the catalog in a preview deployment. Rebuild after changing the token so statically rendered pages use the new value.

## Brand assets

`MiloCinema-Logo-Pack.zip` includes the SVG masters, transparent PNG variants, favicon, app icons, social preview, and usage sheet. Run `node scripts/export-brand.mjs` to regenerate the source assets and the files used by the website.
