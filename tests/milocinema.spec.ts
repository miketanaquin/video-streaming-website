import { expect, test } from "@playwright/test";

test("browses, searches, saves and removes a movie", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Dune: Part Two", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Show Interstellar, slide 2/ }).click();
  await expect(page.getByRole("heading", { name: "Interstellar", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Search" }).click();
  const search = page.getByRole("dialog", { name: "Search the catalog" });
  await search.getByRole("searchbox", { name: "Movie title" }).fill("Dune");
  await expect(page).toHaveURL(/\/$/);
  await search.getByRole("link", { name: /Dune: Part Two/ }).click();
  await expect(page).toHaveURL(/\/movie\/693134$/);
  await page.getByRole("button", { name: "Add Dune: Part Two to My List" }).click();
  await expect(page.getByRole("button", { name: "Remove Dune: Part Two from My List" })).toBeVisible();
  await page.getByRole("link", { name: "My List" }).click();
  await expect(page).toHaveURL(/\/my-list$/);
  await page.reload();
  await expect(page.getByRole("link", { name: /Dune: Part Two/ })).toBeVisible();
  await page.getByRole("button", { name: "Remove Dune: Part Two from My List" }).click();
  await expect(page.getByRole("heading", { name: "Your list is empty" })).toBeVisible();
});

test("legacy search links open a dismissible modal and preserve the resting scroll position", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/search?q=Interstellar");
  const dialog = page.getByRole("dialog", { name: "Search the catalog" });
  const input = dialog.getByRole("searchbox", { name: "Movie title" });
  const trigger = page.getByRole("button", { name: "Search", exact: true });
  await expect(input).toHaveValue("Interstellar");
  await expect(dialog.getByRole("link", { name: /Interstellar/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page).toHaveURL(/\/$/);

  await page.evaluate(() => window.scrollTo(0, 270));
  const scroll = await page.evaluate(() => scrollY);
  const bounds = await trigger.boundingBox();
  if (!bounds) throw new Error("The sticky Search button is missing.");
  // Locator.click can scroll a sticky control into view before sending the pointer event.
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(input).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(scroll);
  await page.keyboard.press("Tab");
  await expect.poll(() => dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
  await dialog.getByRole("button", { name: "Close search" }).click();
  await expect(trigger).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(scroll);
});

test("search keeps the latest query and appends scrollable pages in the modal", async ({ page }) => {
  const dune = { id: 693134, mediaType: "movie", title: "Dune: Part Two" };
  const interstellar = { id: 157336, mediaType: "movie", title: "Interstellar" };
  const oppenheimer = { id: 872585, mediaType: "movie", title: "Oppenheimer" };
  let releaseSlowResult = () => {};
  const slowResult = new Promise<void>(resolve => { releaseSlowResult = resolve; });
  await page.route("**/api/search?**", async route => {
    const params = new URL(route.request().url()).searchParams;
    if (params.get("q") === "Dune") {
      await slowResult;
      await route.fulfill({ json: { results: [dune], pages: 1, source: "live" } }).catch(() => {});
      return;
    }
    const results = params.get("page") === "2" ? [oppenheimer] : [interstellar];
    await route.fulfill({ json: { results, pages: 2, source: "live" } });
  });
  await page.goto("/movies");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Search the catalog" });
  const input = dialog.getByRole("searchbox");
  const sent = page.waitForRequest(request => request.url().includes("/api/search?q=Dune"));
  await input.fill("Dune");
  await input.press("Enter");
  await sent;
  await input.fill("Interstellar");
  await expect(dialog.getByRole("link", { name: /Interstellar/ })).toBeVisible();
  releaseSlowResult();
  await dialog.getByRole("button", { name: "Show more" }).click();
  await expect(dialog.getByRole("link", { name: /Oppenheimer/ })).toBeVisible();
  await expect(dialog.getByRole("link", { name: /Dune/ })).toHaveCount(0);
  await expect(page).toHaveURL(/\/movies$/);
});

test("poster cards open Quick View in place and link to the inline trailer", async ({ page, isMobile }) => {
  await page.route("https://www.youtube-nocookie.com/**", route => route.abort());
  await page.goto("/");
  const trigger = page.getByRole("region", { name: "Trending Movies" })
    .getByRole("link", { name: /Dune: Part Two/ });
  await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
  await trigger.focus();
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Dune: Part Two" });
  await expect(dialog.getByRole("heading", { name: "Dune: Part Two" })).toBeVisible();
  await expect(dialog.locator("iframe")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Add Dune: Part Two to My List" }).click();
  await expect(dialog.getByRole("button", { name: "Remove Dune: Part Two from My List" })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Go to trailer" })).toHaveAttribute("href", "/movie/693134#trailer");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page).toHaveURL(/\/$/);
  if (isMobile) {
    await trigger.locator(".poster").tap();
  } else {
    const intercepted = await trigger.evaluate(link => {
      let intercepted = false;
      window.addEventListener("click", event => {
        intercepted = event.defaultPrevented;
        event.preventDefault();
      }, { once: true });
      link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true }));
      return intercepted;
    });
    expect(intercepted).toBe(false);
    await expect(dialog).toBeHidden();
    await trigger.locator(".poster").click();
  }
  await dialog.getByRole("link", { name: "Go to trailer" }).click();
  await expect(page).toHaveURL(/\/movie\/693134#trailer$/);
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "Watch Trailer" }).click();
  await expect(page.getByRole("region", { name: "Dune: Part Two trailer" }).locator("iframe")).toHaveAttribute("src", /youtube-nocookie/);
});

test("offers a trailer fallback and handles a title without a trailer", async ({ page }) => {
  await page.route("https://www.youtube-nocookie.com/**", route => route.abort());
  for (const [path, title] of [["/movie/693134", "Dune: Part Two"], ["/tv/693134", "Dune: Prophecy"]]) {
    await page.goto(path);
    await expect(page.locator("iframe")).toHaveCount(0);
    await page.getByRole("button", { name: "Watch Trailer" }).click();
    const player = page.getByRole("region", { name: `${title} trailer` });
    await expect(player).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(player.getByRole("link", { name: "Open on YouTube" })).toHaveAttribute("href", /youtube\.com\/watch/);
    await page.getByRole("button", { name: "Close trailer" }).click();
    await expect(player).toBeHidden();
    await expect(page.locator("iframe")).toHaveCount(0);
  }
  await page.goto("/movie/348");
  await expect(page.getByText("No trailer available for this title.")).toBeVisible();
});

test("finds picks by mood and supports surprise and empty results", async ({ page, request }) => {
  await page.goto("/#tonights-pick");
  const picks = page.locator("#tonights-pick");
  await picks.getByRole("button", { name: "Find my picks" }).click();
  await expect(picks.getByRole("link", { name: /The Grand Budapest Hotel/ })).toBeVisible();
  await expect(picks.locator(".recommendation")).toHaveCount(3);
  await expect(picks.getByText(/min\b/)).toHaveCount(0);
  await picks.getByText("Romantic", { exact: true }).click();
  await picks.getByRole("button", { name: "Find my picks" }).click();
  await expect(picks.getByText("No films match this mood. Try another one.")).toBeVisible();
  const surprise = page.waitForRequest(req => req.url().includes("/api/picks?mood="));
  await picks.getByRole("button", { name: "Surprise me" }).click();
  const query = new URL((await surprise).url()).searchParams;
  expect(query.get("mood")).not.toBe("10749");
  expect(query.has("duration")).toBe(false);
  const legacy = await request.get("/api/picks?mood=35&duration=90");
  expect(legacy.status()).toBe(200);
  expect(await legacy.json()).toMatchObject({ movies: [] });
});

test("home advances featured films and places Tonight’s Pick after trending TV shows", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const featured = page.getByRole("region", { name: "Featured movies" });
  const first = featured.getByRole("button", { name: /Show Dune: Part Two/ });
  const second = featured.getByRole("button", { name: /Show Interstellar/ });
  await page.mouse.move(1, 1);
  await expect(first).toHaveAttribute("aria-current", "true");
  await expect(featured.getByRole("button", { name: /^(Play|Pause) featured slides$/ })).toHaveCount(0);
  await expect(second).toHaveAttribute("aria-current", "true", { timeout: 10000 });
  await first.press("Enter");
  await expect(first).toHaveAttribute("aria-current", "true");
  await page.waitForTimeout(7200);
  await expect(first).toHaveAttribute("aria-current", "true");

  for (const name of ["Trending Movies", "Top Rated", "Trending TV Shows"]) {
    const section = page.getByRole("region", { name });
    const next = section.getByRole("button", { name: /Next titles/ });
    const expectCenteredArrows = async () => {
      const offsets = await section.locator(".rail-track").evaluate(track => {
        const poster = track.querySelector(".poster")!.getBoundingClientRect();
        const posterCenter = poster.top + poster.height / 2;
        return Array.from(track.querySelectorAll(".rail-button"), arrow => {
          const bounds = arrow.getBoundingClientRect();
          return bounds.top + bounds.height / 2 - posterCenter;
        });
      });
      expect(offsets).toHaveLength(2);
      for (const offset of offsets) expect(offset).toBeCloseTo(0, 0);
    };
    await expect(next).toBeEnabled();
    await expectCenteredArrows();
    if (isMobile) await next.tap();
    else await next.click();
    const rail = section.locator(".poster-row");
    await expect.poll(() => rail.evaluate(row => row.scrollLeft)).toBeGreaterThan(0);
    await expectCenteredArrows();
    expect(await rail.evaluate(row => getComputedStyle(row).scrollbarWidth)).toBe("none");
  }
  await expect(page.locator(".home-content > section").getByRole("heading", { level: 2 })).toHaveText([
    "Trending Movies", "Top Rated", "Trending TV Shows", "Tonight’s Pick", "Recently Released", "Popular Movies", "Upcoming",
  ]);
  await expect(page.getByRole("region", { name: "Recently Released" }).getByRole("link", { name: /Fixture Recent Release/ })).toHaveCount(1);
  const popular = page.getByRole("region", { name: "Popular Movies" });
  await expect(popular.getByRole("link", { name: "Browse movies" })).toHaveAttribute("href", "/movies");
  await expect(popular.locator(".poster-row").getByRole("link", { name: /Parasite/ })).toHaveAttribute("href", "/movie/496243");
});

test("home shows the TMDB Top Rated order and default Upcoming releases", async ({ page }) => {
  await page.goto("/");
  const topRated = page.getByRole("region", { name: "Top Rated" });
  await expect(topRated.locator(".movie-rank")).toHaveText(Array.from({ length: 12 }, (_, index) => String(index + 1)));
  const rankedPoster = (await topRated.locator(".poster").first().boundingBox())!;
  const trending = page.getByRole("region", { name: "Trending Movies" });
  const trendingPoster = (await trending.locator(".poster").first().boundingBox())!;
  expect(rankedPoster.width).toBeCloseTo(trendingPoster.width);
  expect(rankedPoster.height).toBeCloseTo(trendingPoster.height);

  if (await page.evaluate(() => matchMedia("(min-width: 901px)").matches)) {
    const visibleCards = await topRated.locator(".poster-row").evaluate(row => {
      const bounds = row.getBoundingClientRect();
      return Array.from(row.children).filter(card => {
        const poster = card.getBoundingClientRect();
        return poster.left >= bounds.left && poster.right <= bounds.right;
      }).length;
    });
    expect(visibleCards).toBe(6);
  }

  const ranks = await topRated.locator(".movie-rank").evaluateAll(elements => elements.map(rank => {
    const style = getComputedStyle(rank);
    const poster = rank.closest(".poster")!.getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(rank);
    const digits = text.getBoundingClientRect();

    return {
      fontSize: style.fontSize,
      strokeWidth: style.webkitTextStrokeWidth,
      bottomOffset: poster.bottom - digits.bottom,
      insidePoster: digits.left > poster.left && digits.right < poster.right &&
        digits.top > poster.top && digits.bottom < poster.bottom,
    };
  }));
  for (const rank of ranks) {
    expect(rank.fontSize).toBe(ranks[0].fontSize);
    expect(rank.strokeWidth).toBe(ranks[0].strokeWidth);
    expect(rank.bottomOffset).toBeCloseTo(ranks[0].bottomOffset);
    expect(rank.insidePoster).toBe(true);
  }
  await expect(topRated.getByRole("link", { name: /Rank 1: Interstellar/ })).toHaveAttribute("href", "/movie/157336");
  await expect(topRated.getByRole("link", { name: /Rank 2: Dune: Part Two/ })).toHaveAttribute("href", "/movie/693134");
  const upcoming = page.getByRole("region", { name: "Upcoming" });
  await expect(upcoming.getByRole("link", { name: /Fixture Default Upcoming/ })).toHaveAttribute("href", "/movie/800002");
  await expect(upcoming.getByText("Theatrical releases")).toHaveCount(0);
});

test("Upcoming distinguishes an empty region from an outage and rejects malformed regions", async ({ page, request }) => {
  const invalid = await request.get("/api/movies/upcoming?region=PHL");
  expect(invalid.status()).toBe(400);
  const regional = await request.get("/api/movies/upcoming?region=ph", { headers: { "x-country": "US" } });
  expect(regional.status()).toBe(200);
  expect(await regional.json()).toMatchObject({ movies: [{ id: 800003 }], source: "live", region: "PH" });
  const outage = await request.get("/api/movies/upcoming?region=CA");
  expect(outage.status()).toBe(503);

  const upcoming = page.getByRole("region", { name: "Upcoming" });

  async function changeRegion(headers: Record<string, string>) {
    await page.setExtraHTTPHeaders(headers);
    const response = page.waitForResponse(result => result.url().endsWith("/api/movies/upcoming"));
    await page.goto("/");
    return response;
  }

  const empty = await changeRegion({ "x-vercel-ip-country": "US" });
  expect(empty.headers()["cache-control"]).toBe("private, no-store");
  expect(await empty.json()).toMatchObject({ movies: [], source: "live", region: "US" });
  await expect(upcoming).toHaveCount(0);

  const philippines = await changeRegion({ "x-country": "PH", "x-vercel-ip-country": "US" });
  expect(await philippines.json()).toMatchObject({ movies: [{ id: 800003 }], region: "PH" });
  await expect(upcoming.getByText("Theatrical releases · Philippines")).toBeVisible();
  await expect(upcoming.getByRole("link", { name: /Fixture Philippine Upcoming/ })).toBeVisible();

  await changeRegion({ "x-country": "CA" });
  await expect(upcoming.getByText("Upcoming movies couldn’t load.")).toBeVisible();

  const unknown = await changeRegion({ "x-country": "PHL", "x-nf-geo": "invalid!" });
  expect(await unknown.json()).toMatchObject({ movies: [{ id: 800002 }], region: null });
  await expect(upcoming.getByRole("link", { name: /Fixture Default Upcoming/ })).toBeVisible();
});

test("reduced motion starts the featured carousel paused", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForTimeout(7200);
  await expect(page.getByRole("button", { name: /Show Dune: Part Two, slide 1/ })).toHaveAttribute("aria-current", "true");
  expect(errors).toEqual([]);
});

test("mobile navigation is usable and the home layout does not overflow", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Open cinema" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Short Films" })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Movies" }).click();
  await expect(page.getByRole("heading", { name: "Movies", exact: true })).toBeVisible();
});

test("retired short film URLs use the site 404 page", async ({ page }) => {
  for (const url of ["/shorts", "/watch/spring"]) {
    const response = await page.goto(url);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  }
});

test("catalog distinguishes partial results, empty results, and outages", async ({ page, request }) => {
  await page.goto("/movies?year=2001");
  await expect(page.getByRole("link", { name: "TMDB page one movie" })).toBeVisible();
  await expect(page.getByText("Some movies on this page couldn’t load.")).toBeVisible();
  await page.goto("/movies?year=2002");
  await expect(page.getByText("The TMDB catalog is unavailable right now.")).toBeVisible();
  await expect(page.getByText("No films match these filters.")).toHaveCount(0);
  await page.goto("/movies?year=1900");
  await expect(page.getByText("No films match these filters.")).toBeVisible();

  const search = await request.get("/api/search", { params: { q: "tmdb unavailable" } });
  expect(search.status()).toBe(503);
  expect(await search.json()).toEqual({ movies: [], pages: 0, source: "unavailable" });
  expect((await request.get("/api/movie/999999")).status()).toBe(503);
  expect((await request.get("/api/movie/999998")).status()).toBe(404);
  expect((await request.get("/api/picks?mood=12&duration=150")).status()).toBe(503);
  const partial = await request.get("/api/picks?mood=53&duration=150");
  expect(partial.status()).toBe(200);
  expect(await partial.json()).toMatchObject({ movies: [{ title: "Parasite" }], incomplete: true, source: "live" });
});

test("saved legacy movie details come from TMDB and the bookmark survives a failed lookup", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("milocinema:list", JSON.stringify([{ id: 693134, title: "Old sample title", rating: 0 }]));
  });
  let available = false;
  await page.route("**/api/movie/693134", route => available ? route.continue() : route.fulfill({ status: 503 }));
  await page.goto("/my-list");
  await expect(page.getByText("This saved movie couldn’t load.")).toBeVisible();
  await expect(page.getByText("Old sample title")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("milocinema:list"))).toContain("693134");
  available = true;
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("link", { name: /Dune: Part Two/ })).toBeVisible();
});

test("header separates Movies and Shows and the old Explore URL preserves filters", async ({ page, request }) => {
  const redirect = await request.get("/explore?genre=12&year=2024&page=1", { maxRedirects: 0 });
  expect(redirect.status()).toBe(308);
  const target = new URL(redirect.headers().location, "http://localhost");
  expect(target.pathname).toBe("/movies");
  expect(Object.fromEntries(target.searchParams)).toEqual({ genre: "12", year: "2024", page: "1" });

  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Main navigation" });
  await expect(navigation.getByRole("link", { name: "Explore" })).toHaveCount(0);
  const trending = page.getByRole("region", { name: "Trending TV Shows" });
  await expect(trending.getByRole("link", { name: /Dune: Prophecy/ })).toHaveAttribute("href", "/tv/693134");
  await navigation.getByRole("link", { name: "Movies" }).click();
  await expect(page.getByRole("heading", { name: "Movies", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Dune: Part Two/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Dune: Prophecy/ })).toHaveCount(0);
  await navigation.getByRole("link", { name: "Shows" }).click();
  await expect(page.getByRole("heading", { name: "Shows", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Dune: Part Two/ })).toHaveCount(0);
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page.getByRole("link", { name: /Dune: Legacy/ })).toBeVisible();
  await page.getByRole("button", { name: "Filters" }).click();
  const genre = page.getByRole("button", { name: "Genre: All genres" });
  await genre.press("ArrowDown");
  await expect(page.getByRole("listbox", { name: "Genre" })).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.getByLabel("First-air year").fill("2024");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByRole("link", { name: /Dune: Prophecy/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Dune: Legacy/ })).toHaveCount(0);
  await expect(page).toHaveURL(/\/shows\?genre=10765&year=2024$/);
  await expect(page.getByRole("button", { name: "Filters" })).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("link", { name: "Remove 2024 filter" }).click();
  await expect(page).toHaveURL(/\/shows\?genre=10765$/);
  await page.goBack();
  await expect(page.getByRole("link", { name: "Remove 2024 filter" })).toBeVisible();
});

test("typed search keeps the query across tabs and paginates only the current category", async ({ page, request }) => {
  const legacy = await request.get("/api/search?q=Dune");
  expect(await legacy.json()).toMatchObject({ movies: [{ title: "Dune: Part Two" }], source: "live" });
  expect((await request.get("/api/search?q=Dune&type=bad")).status()).toBe(400);
  let releaseMovie = () => {};
  const movieDelay = new Promise<void>(resolve => { releaseMovie = resolve; });
  await page.route("**/api/search?**", async route => {
    if (new URL(route.request().url()).searchParams.get("type") === "movie") await movieDelay;
    await route.continue().catch(() => {});
  });

  await page.goto("/shows");
  await page.getByRole("button", { name: "Search" }).click();
  const dialog = page.getByRole("dialog", { name: "Search the catalog" });
  const movieRequest = page.waitForRequest(req => req.url().includes("q=Dune") && req.url().includes("type=movie"));
  await dialog.getByRole("searchbox", { name: "Movie title" }).fill("Dune");
  await movieRequest;
  await dialog.getByRole("tab", { name: "Shows" }).click();
  releaseMovie();
  await expect(dialog.getByRole("searchbox")).toHaveValue("Dune");
  await expect(dialog.getByRole("link", { name: /Dune: Prophecy/ })).toBeVisible();
  await dialog.getByRole("button", { name: "Show more" }).click();
  await expect(dialog.getByRole("link", { name: /Dune: Legacy/ })).toBeVisible();
  await expect(dialog.getByRole("link", { name: /Dune: Part Two/ })).toHaveCount(0);
  await dialog.getByRole("tab", { name: "People" }).click();
  await expect(dialog.getByRole("link", { name: /Dune Director/ })).toHaveAttribute("href", "/person/901");
  await dialog.getByRole("tab", { name: "Collections" }).click();
  await expect(dialog.getByRole("link", { name: /Dune Collection/ })).toHaveAttribute("href", "/collection/902");
});

test("series detail links to episodes and handles special seasons", async ({ page, request }) => {
  await page.goto("/tv/693134");
  await expect(page.getByRole("heading", { name: "Dune: Prophecy" })).toBeVisible();
  await page.getByRole("link", { name: /Specials.*0 episodes/ }).click();
  await expect(page.getByText("No episodes are listed for this season.")).toBeVisible();
  await page.getByRole("button", { name: "Season: Specials" }).click();
  await page.getByRole("option", { name: "Season 1" }).click();
  const episodes = page.getByRole("region", { name: "Episodes" });
  await expect(episodes.getByRole("link")).toHaveCount(12);
  const pages = episodes.getByRole("navigation", { name: "Episode pages" });
  await pages.getByRole("button", { name: "Next" }).click();
  await expect(episodes.getByRole("link", { name: /Fixture episode 13/ })).toHaveAttribute("href", "/tv/693134/season/1/episode/13");
  await pages.getByRole("button", { name: "Previous" }).click();
  await page.getByRole("link", { name: /The Hidden Hand/ }).click();
  await expect(page.getByRole("heading", { name: "The Hidden Hand" })).toBeVisible();
  await expect(page.getByText("66 min")).toBeVisible();
  expect((await request.get("/tv/693134/season/1/episode/500")).status()).toBe(404);
});

test("movie details include credits, collections, reviews and recommendations", async ({ page }) => {
  await page.route(/^https:\/\/image\.tmdb\.org\/.*\/(performer|k7rP0YqnZfOy2UUDHfAsretHBnk|bEA15zMnkcXlRroYjKrFUWiiK7y)\.jpg$/, route => route.fulfill({
    contentType: "image/gif",
    body: Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64"),
  }));
  await page.goto("/movie/693134");
  await expect(page.locator(".title-sections h2")).toHaveText(["Cast and crew", "Where to Watch", "TMDB reviews", "Related movies"]);
  const actions = page.locator(".detail-actions");
  const save = actions.getByRole("button", { name: /Add .* to My List/ });
  const collection = actions.getByRole("link", { name: "View film collection" });
  await expect(save).toBeVisible();
  await expect(collection).toHaveAttribute("href", "/collection/902");
  expect((await collection.boundingBox())!.y).toBeCloseTo((await save.boundingBox())!.y);
  const reviews = page.getByRole("region", { name: "TMDB reviews" });
  const width = page.viewportSize()!.width;
  const hasTwoColumns = width >= 900;
  const cards = reviews.locator("article");
  const cardHeights = () => cards.evaluateAll(elements => elements.map(card => card.getBoundingClientRect().height));
  await expect(cards).toHaveCount(4);
  await expect.poll(() => reviews.locator(".review-list").evaluate(grid =>
    getComputedStyle(grid).gridTemplateColumns.split(" ").length)).toBe(hasTwoColumns ? 2 : 1);
  const collapsedHeights = await cardHeights();
  const anotherReview = reviews.locator("article").filter({ hasText: "Another Reviewer" });
  if (hasTwoColumns) {
    expect(collapsedHeights[0]).toBeCloseTo(collapsedHeights[1]);
    expect(collapsedHeights[2]).toBeCloseTo(collapsedHeights[3]);
    const fourthReview = reviews.locator("article").filter({ hasText: "Fourth Reviewer" });
    expect((await anotherReview.locator("summary").boundingBox())!.y).toBeCloseTo((await fourthReview.locator("summary").boundingBox())!.y);
  } else {
    expect(collapsedHeights[0]).toBeLessThan(collapsedHeights[1]);
  }
  const shortReview = reviews.locator("article").filter({ hasText: "Fixture Reviewer" });
  await expect(shortReview.getByText("A review from TMDB.")).toBeVisible();
  await expect(shortReview.locator("time, summary, .review-rating")).toHaveCount(0);
  const longReview = reviews.locator("article").filter({ hasText: "Detailed Reviewer" });
  await expect(longReview.getByText("Mar 1, 2024")).toBeVisible();
  await expect(longReview.getByText("8.5/10", { exact: false })).toBeVisible();
  const finalParagraph = longReview.getByText(/This is the final paragraph/);
  await expect(finalParagraph).toBeHidden();
  await longReview.locator("summary").filter({ hasText: "Read full review" }).click();
  await expect(finalParagraph).toBeVisible();
  const expandedHeights = await cardHeights();
  expect(expandedHeights[1]).toBeGreaterThan(collapsedHeights[1]);
  expect(expandedHeights[0]).toBeCloseTo(hasTwoColumns ? expandedHeights[1] : collapsedHeights[0]);
  expect(expandedHeights.slice(2)).toEqual(collapsedHeights.slice(2));
  await anotherReview.locator("summary").filter({ hasText: "Read full review" }).click();
  await expect(anotherReview.locator("details")).toHaveJSProperty("open", true);
  await expect(finalParagraph).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await anotherReview.locator("summary").filter({ hasText: "Show less" }).click();
  await longReview.locator("summary").filter({ hasText: "Show less" }).click();
  await expect(finalParagraph).toBeHidden();
  expect(await cardHeights()).toEqual(collapsedHeights);
  await expect(reviews.getByRole("link", { name: "More reviews on TMDB" })).toHaveAttribute("href", /movie\/693134\/reviews$/);
  await expect(page.getByRole("link", { name: /Interstellar/ })).toHaveAttribute("href", "/movie/157336");
  await expect(page.locator(".credit-people li")).toHaveCount(6);
  const performer = page.getByRole("link", { name: "Dune Performer Lead" }).locator("img");
  await expect(performer).toHaveAttribute("src", /performer\.jpg$/);
  await expect(performer).toHaveCSS("object-position", "50% 43%");
  await expect(page.getByRole("link", { name: "Fixture actor 1" }).locator("img")).toHaveCSS("object-position", "50% 35%");
  await expect(page.getByRole("link", { name: "Fixture actor 2" }).locator("img")).toHaveCSS("object-position", "50% 60%");
  await expect(page.getByRole("link", { name: "Fixture actor 3" }).locator(".credit-photo svg")).toBeVisible();
  const columns = width < 600 ? 1 : width < 960 ? 2 : 3;
  await expect.poll(() => page.locator(".credit-people").evaluate(grid =>
    getComputedStyle(grid).gridTemplateColumns.split(" ").length)).toBe(columns);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.getByRole("button", { name: "Show all 7" }).click();
  await expect(page.locator(".credit-people li")).toHaveCount(7);
  await page.getByRole("button", { name: "Crew", exact: true }).click();
  await page.getByRole("link", { name: "Dune Director Director", exact: true }).click();
  await expect(page.getByText(/A biography from TMDB/)).toBeVisible();
  await expect(page.getByText(/They continue to make films/)).toHaveCount(0);
  await page.getByRole("button", { name: "Read more" }).click();
  await expect(page.getByText(/They continue to make films/)).toBeVisible();
  await page.getByRole("button", { name: "Show less" }).click();
  const filmography = page.getByRole("region", { name: "Movie and TV credits" });
  await expect(filmography.getByRole("link")).toHaveCount(8);
  await filmography.getByRole("button", { name: "Next" }).click();
  await expect(filmography.getByRole("link")).toHaveCount(2);
  await filmography.getByRole("button", { name: "Shows" }).click();
  await expect(filmography.getByRole("link")).toHaveCount(1);
  await expect(page.getByRole("link", { name: /Dune: Prophecy/ })).toHaveAttribute("href", "/tv/693134");
  await filmography.getByRole("button", { name: "Movies" }).click();
  await page.getByRole("link", { name: /Dune: Part Two/ }).click();
  await page.getByRole("link", { name: "View film collection" }).click();
  await expect(page.getByRole("heading", { name: "Dune Collection" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Dune: Part Two/ })).toBeVisible();
  await page.getByRole("link", { name: /Interstellar/ }).click();
  await page.getByRole("dialog", { name: "Interstellar" }).getByRole("link", { name: "Full details" }).click();
  await expect(page.getByText("No trailer available for this title.")).toBeVisible();
  await expect(actions.getByRole("button", { name: "Add Interstellar to My List" })).toBeVisible();
  await expect(actions.getByRole("link", { name: "View film collection" })).toHaveAttribute("href", "/collection/902");
  await expect(reviews.locator(".review-list")).toHaveCSS("max-width", "832px");
});

test("movie and TV providers use the request country and distinguish missing data", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("milocinema:watch-region", "US"));
  await page.setExtraHTTPHeaders({ "x-country": "ph" });
  await page.goto("/movie/693134");
  const watch = page.getByRole("region", { name: "Where to Watch" });
  await expect(watch.getByText("Philippines", { exact: true })).toBeVisible();
  await expect(watch.getByRole("button")).toHaveCount(0);
  await expect(watch).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(watch.getByText("Fixture Streaming")).toBeVisible();
  await expect(watch.getByText("Fixture Rental")).toBeVisible();
  await expect(watch.getByText("Fixture Purchase")).toBeVisible();
  await expect(watch.getByRole("link", { name: "JustWatch" })).toBeVisible();
  await expect(watch.getByRole("link", { name: "See watch options on TMDB" })).toHaveAttribute("href", /locale=PH/);

  await page.goto("/movie/157336");
  await expect(watch.getByText("No watch options are listed for the Philippines.")).toBeVisible();

  await page.goto("/tv/693134");
  await expect(page.locator(".title-sections h2")).toHaveText(["Cast and crew", "Where to Watch", "Seasons"]);
  await expect(watch.getByText("Philippines", { exact: true })).toBeVisible();
  await expect(watch.getByText("Fixture Streaming")).toBeVisible();
  await expect(page.getByRole("link", { name: "View film collection" })).toHaveCount(0);

  const netlifyGeo = Buffer.from(JSON.stringify({ country: { code: "PH" } })).toString("base64");
  await page.setExtraHTTPHeaders({ "x-country": "ZZ", "x-nf-geo": netlifyGeo, "x-vercel-ip-country": "US" });
  await page.reload();
  await expect(watch.getByText("Philippines", { exact: true })).toBeVisible();
  await expect(watch.getByText("Fixture Streaming")).toBeVisible();

  const malformedGeo = Buffer.from(JSON.stringify({ country: { code: 123 } })).toString("base64");
  await page.setExtraHTTPHeaders({ "x-nf-geo": malformedGeo, "x-vercel-ip-country": "US" });
  await page.reload();
  await expect(watch.getByText("United States", { exact: true })).toBeVisible();
  await expect(watch.getByText("No watch options are listed for this country.")).toBeVisible();
  await expect(watch.getByText("Fixture Streaming")).toHaveCount(0);

  await page.goto("/movie/348");
  await expect(page.getByRole("heading", { name: "Alien" })).toBeVisible();
  await expect(watch.getByText("Watch availability couldn’t load.")).toBeVisible();

  await page.setExtraHTTPHeaders({ "x-vercel-ip-country": "PHL" });
  await page.goto("/movie/693134");
  await expect(watch.getByText("Your country couldn’t be detected.")).toBeVisible();
  await page.setExtraHTTPHeaders({});
  await page.reload();
  await expect(watch.getByText("Your country couldn’t be detected.")).toBeVisible();
});

test("a show saved from Quick View can coexist with a movie with the same ID", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("milocinema:list")) localStorage.setItem("milocinema:list", "[693134]");
  });
  await page.goto("/");
  const trigger = page.getByRole("region", { name: "Trending TV Shows" })
    .getByRole("link", { name: /Dune: Prophecy/ });
  await trigger.focus();
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Dune: Prophecy" });
  await expect(dialog.getByRole("link", { name: "Go to trailer" })).toHaveAttribute("href", "/tv/693134#trailer");
  await expect(dialog.getByRole("link", { name: "Full details" })).toHaveAttribute("href", "/tv/693134");
  await dialog.getByRole("button", { name: "Add Dune: Prophecy to My List" }).click();
  await expect(dialog.getByRole("button", { name: "Remove Dune: Prophecy from My List" })).toBeVisible();
  await dialog.getByRole("button", { name: "Close Quick View" }).click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("milocinema:list") ?? "[]"))).toEqual([
    { id: 693134, mediaType: "tv" }, { id: 693134, mediaType: "movie" },
  ]);
  await page.goto("/shows");
  await page.getByRole("link", { name: /Dune: Prophecy/ }).click();
  await dialog.getByRole("link", { name: "Full details" }).click();
  await expect(page).toHaveURL(/\/tv\/693134$/);
  await expect(dialog).toBeHidden();
  await page.goto("/my-list");
  await expect(page.getByRole("link", { name: /Dune: Prophecy/ })).toHaveAttribute("href", "/tv/693134");
  await expect(page.getByRole("link", { name: /Dune: Part Two/ })).toHaveAttribute("href", "/movie/693134");
  await page.getByRole("button", { name: "Remove Dune: Prophecy from My List" }).click();
  await expect(page.getByRole("link", { name: /Dune: Prophecy/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Dune: Part Two/ })).toBeVisible();
});
