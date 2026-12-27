# Architecture

## Shape

```
Browser
  read export ZIP (or call /api/feed)
  filter month, apply switches and picker
  draw the image on a canvas, download or share it

Server functions (Cloudflare Pages Functions, pages.dev)
  /api/feed      username -> latest diary entries from the RSS feed
  /api/film      title + year or TMDB id -> poster, runtime, genres
  /api/headline  version 2
```

No database in version 1. No build step unless one is needed.

## Choices

- Plain HTML, CSS and JavaScript. One page.
- No libraries. The ZIP is unpacked by `site/lib/zip.js` using the browser's built-in decompression (D-30).
- `site/app.js` is the page and its controls, `site/recap.js` draws, saves and shares the image, `site/motion.js` holds the animation.
- The app is in `site/`, server functions in `functions/`. Run it locally with `npm run dev`, test with `npm test`.
- Images are drawn on a canvas in the browser, so there is no rendering server.
- All layouts take the same list of films and draw it. Splitting into several images is shared, not repeated per layout.
- Tests use Node's built-in test runner.

## Data

Each diary entry becomes:

```
{ title, year, watchedDate, rating?, rewatch, liked?, reviewText?, tmdbId?, posterUrl? }
```

### RSS feed (checked 2026-12-25)

- Fields seen: `letterboxd:filmTitle`, `filmYear`, `watchedDate`, `memberRating`, `memberLike`, `rewatch`, `tmdb:movieId`. Poster and review text are inside `description`.
- Holds at most 10 films and 10 lists. List items have no `watchedDate` and are skipped.
- Unrated films have no `memberRating`.
- Poster images on `a.ltrbxd.com` sent no `Access-Control-Allow-Origin` header, so a canvas cannot export them. TMDB's poster images send `*` and a canvas with them exports (checked 2026-12-26), so TMDB posters are used and no passthrough is needed.
- Fetching worked from a home computer. Not yet tested from Cloudflare.

### Export ZIP

Confirmed with a real export on 2026-12-26:

- `diary.csv`: `Date, Name, Year, Letterboxd URI, Rating, Rewatch, Tags, Watched Date`. Filter on `Watched Date`, not `Date`. `Rewatch` is `Yes` or empty. `Rating` may be empty.
- `reviews.csv`: the same plus `Review`. Its `Letterboxd URI` matches the diary row.
- `profile.csv` holds the email address and real name. Read only `Username` from it and nothing else.
- `deleted/` and `orphaned/` folders are ignored.

The CSVs have no posters or TMDB ids, so films are matched on TMDB by title and year. An unmatched film gets a text card with its title, never a blank.

The ZIP is read in the browser. Only titles and years leave the device, for poster lookup. In version 2, review text is sent to a model only if the user turns the headline on, and the page says so first.

## Limits of the free services

| Service | What we know | Check before relying on it |
|---|---|---|
| Cloudflare Pages | Free tier with server functions (from general knowledge) | Current terms and usage caps |
| TMDB | [Terms](https://www.themoviedb.org/api-terms-of-use) read 2026-12-26: non-commercial only, TMDB logo and notice required, no caching past 6 months, no use of its content to train or validate AI | Show the logo and notice before release |
| Gemini, Groq, Cloudflare Workers AI | Free tiers reported. Limits change often | Official pages, at the start of version 2 |

## Security

- Usernames are validated against a strict pattern before they are put in a URL.
- Film titles and review text are untrusted. They are drawn as text, never inserted as HTML.
- API keys stay in Cloudflare environment variables, never in the repo or the browser.
- Lookup endpoints are rate limited per visitor in `functions/api/_middleware.js`. The counts are kept in one server's memory, so it slows abuse down without stopping it.
