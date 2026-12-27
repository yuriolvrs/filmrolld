# 2026 Rewind (the year recap), version 1

Agreed with the owner on 2026-12-27 (D-24, D-75, D-76). Nothing is built yet.

The mockups are in `.impeccable/mocks/year/recap.html` on the owner's computer. They are not in git, because they hold data from the export. The page codes below match them.

## Getting there

A card on the results page, shown after the upload, reading "Your 2026 Rewind is ready" (D-77, D-78). With only a username, the card asks for the ZIP.

## Pages

| Section | Pages |
|---|---|
| My Year | Y1 film wall, then month by month. Y3 four numbers. Y4 director. Y5 actor. Y10 longest review. Y11 a film a month. I4 five-star films. Y15 favorites |
| New Releases | R1 top 10, editable. R2 tier list. R4 hot takes against TMDB ratings. R12 ballot with six awards. R14 bingo. Day one, hidden gem, most seen actor (D-81) |
| AI pages | A9 thread between films. A11 eras. A13 what you praise. A19 best-rated kind of film. A17 your city |
| Share images | S1 year on one card. S2 new releases. S5 film count filled with posters. S6 film, director, actor and genre. S7 top five on film strips |

The ballot's six awards: film, director, actor of the year, performance, screenplay, cinematography.

Order of the releases part: "Now showing", day one, bingo, most seen actor, hidden gem, hot takes, tier list, top 10, awards. Actor of the year is the person's pick among actors in 2026 releases, shown with those films; the other awards each go to one film.

## Which pages need a model

| Page | Model | If the model fails or the person says no |
|---|---|---|
| A9 | Yes | Page is left out |
| A13 | Yes | Page is left out |
| A11 | Names only | Plain names, such as "Batman spring" |
| A19 | No | |
| A17 | No. TMDB tags and our own list of places | |

## Rules

- Count only a film's latest rating, from `ratings.csv`.
- A new release goes by its cinema date. Letterboxd's year can be earlier (Obsession is listed as 2025).
- Quotes are word for word, with "…" where the review goes on. The site checks each quote against the review.
- Every number says what it counts, and each page has one short line explaining it.
- A page with too little to show is left out. For example, a city needs several films.
- A page the person fills in (ballot, favorites) says so, and can't be saved while empty.
- Nothing calls the person out for rewatching or for finishing a series.
- Ask before sending any review to a model. Nothing is stored (D-14).

## Build order

The look is a film reel (D-79). Started early, on 2026-12-27, hidden behind `?rewind`. The month version still comes first. Times are Claude's working time and do not include the owner's phone checks or judging model answers.

| Step | What | Time |
|---|---|---|
| 1 | Test two or three free models on the owner's reviews and pick one. Needs the owner's Cloudflare sign-in | 1 to 2 hours |
| 2 | Year numbers, plus runtime, cast, director, genres, tags and cinema date from TMDB | 1 to 2 hours |
| 3 | My Year and New Releases pages | 2 to 3 hours |
| 4 | Share images | 1 hour |
| 5 | AI pages, the "allow AI" choice, fallbacks | 2 hours |

Total: about 7 to 10 hours. The model steps are the least certain.

## Risks

- A free model may not do A9 or A13 well enough. Test it first, and leave the page out if it can't.
- Lookups are limited to 200 a minute per visitor (D-48). Fetch a film's poster and details in one lookup, and pace heavy years.
- Cloudflare's free AI allowance is 10,000 Neurons a day. What one recap costs has not been checked.
- A review quote or a model's sentence can spoil a film. Check this in testing.
- A TV miniseries can match the wrong film (seen with The Penguin). Fix before the recap.
- TMDB tags have gaps, so A17 and A19 can miss films.
- A17's posters are too small to read in the mockup. Redesign when building.

## Not decided

- The order of the AI pages within the recap.
