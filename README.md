# Filmrolld

Turn your month or year of films into images you can post.

**Try it: [filmrolld.pages.dev](https://filmrolld.pages.dev/)**

![Three example recaps of a made-up January: a ticket roll, a favorites grid and a video store rack](site/preview.jpg)

## What it does

- Takes your films from a Letterboxd export (ZIP) or your Letterboxd username. A username only gets your latest 10 diary entries. Without Letterboxd, you can add films by hand.
- Draws the month in 26 layouts: diary grids, paper and modern tickets, cinema scenes and a video store.
- Lets you fix a wrong match, pick another poster, leave films out and add missing ones.
- Saves images in Story, Post and Square sizes, dark or light.
- With an export, it also shows a 2026 Rewind of your year.

## Your data

The export is read in your browser. Film titles and years, what you type in the film search, and TMDB ID numbers are sent to find posters and details. A username is sent to fetch your public diary from Letterboxd. Your ratings, reviews and watch dates are never sent. Your films are not stored on a server.

## How it is built

Plain HTML, CSS and JavaScript with no build step or libraries. Images are drawn on a canvas in the browser. Two small Cloudflare Pages Functions read the Letterboxd feed and look films up on TMDB. More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## My part

I defined the concept, made the product decisions, designed the look and layouts through rounds of mockups, tested it on real devices, and found and resolved bugs. Claude Code assisted with writing the code. Decisions are recorded in [docs/DECISIONS.md](docs/DECISIONS.md).

## Run it locally

You need Node.js and a free [TMDB API key](https://www.themoviedb.org/settings/api). Put the key in a file named `.env`:

```
TMDB_API_KEY=your-key
```

Then run `npm run dev`. Run the tests with `npm test`.

## Project documents

| Document | What is in it |
|---|---|
| [ROADMAP.md](ROADMAP.md) | Where the project is and what is left |
| [PRODUCT.md](PRODUCT.md) | Requirements |
| [DESIGN.md](DESIGN.md) | How the website looks |
| [docs/DECISIONS.md](docs/DECISIONS.md) | What was decided and why |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How it works |
| [docs/UX.md](docs/UX.md) | Interface and writing rules |
| [docs/EVALS.md](docs/EVALS.md) | How the planned AI headline will be judged |
| [docs/TEST-PLAN.md](docs/TEST-PLAN.md) | How everything else is tested |

## Credits

This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB. Not affiliated with Letterboxd. Posters belong to their studios. Font licences are in [site/fonts](site/fonts), and sound sources are in [site/sounds](site/sounds/README.md).
