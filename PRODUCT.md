# Product requirements

<!-- impeccable:product-schema 1 -->

Name: Filmrolld, at `filmrolld.pages.dev`.

## Platform

web

## Stack

Delegated to Claude. Plain HTML, CSS and JavaScript, with a few server functions on Cloudflare Pages. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Users

People who log films on Letterboxd and want to post their month as a story or as part of a monthly photo dump. Mostly on a phone. Some log more than 30 films a month.

## Product Purpose

Turn one month of a Letterboxd diary into an image worth posting. It should take under a minute from opening the site to saving the image.

## Positioning

A month, not a year. One finished image, not a slideshow. It still looks good with 60 films.

## Operating Context

The user opens the site on their phone, gets their films in, picks a layout, adjusts it, saves the image and posts it from Instagram or a similar app.

## Capabilities and Constraints

### Getting films in

- Upload of the Letterboxd data export (ZIP), the only way to get a complete month. A step-by-step tutorial covers signing in on a phone browser, exporting and uploading.
- Username, which gives the latest 10 diary entries only. The site says so.
- With either path, users can edit films and add missing ones by title search.

### Version 1

- Every diary entry in the chosen month, with or without a review.
- "Reviewed only" switch.
- Rewatches appear each time, with a small mark. The count can read "34 watches, 32 films".
- A film picker to include or exclude any film, at any count.
- Opens on the current month, labelled "so far". During days 1 to 7 it opens on the previous month.
- Layouts: poster grid, poster calendar, contact sheet, film strips, video store shelf, black tickets, cinema tickets, printed tickets, cinema hall. None uses fonts common in AI-generated design.
- Story (9:16), post (4:5) and square (1:1) sizes.
- Share button (phone share menu), save button, and "copy link". The site address is printed small on the image.
- Dark by default, with a light option.
- Always shown: month, film count, average rating, username, rating per film. Username and ratings can be hidden.
- Optional: hours watched and top genre.
- One image up to about 60 films, then numbered images. No selected film is dropped without saying so.
- A clear notice when the month may be incomplete.

### Version 2

- Optional AI headline ("month in one line"), available on every layout and off unless the user turns it on.
- Regenerate up to 3 times, or remove it.
- One playful voice. It may tease habits. It never insults the user or spoils a film.
- Free models only. If none is available, the image is made without a headline.

### Later, only if easy

Receipt, rating tiers, constellation, front page, poster mosaic, carousel dump, bingo card, top 9. Selectable headline tones.

### Constraints

- Free to use and free to run. No ads. No paid services.
- No accounts. Nothing about usernames or uploads is stored on our side; a tab keeps its own films until it is closed (D-72). Anonymous visit counts only.
- Not affiliated with Letterboxd, and the site says so. It credits TMDB as TMDB's terms require.
- Friends can try version 1 by 2026-12-30.

## Evidence on Hand

No users, testimonials or usage numbers yet. Do not invent any. Sample data in mockups must be clearly made up.

## Product Principles

1. The image is the product. The interface stays out of its way.
2. Never silently show an incomplete month.
3. Every feature works without the AI part.
4. Collect nothing that is not needed to make the image.

## Accessibility & Inclusion

WCAG 2.2 AA for the site. Ratings in images use shapes, not colour alone. The downloaded image gets a suggested alt text the user can copy.

## Success

- A 32-film month produces a readable image on a phone.
- From upload to saved image in under a minute.
- The owner would post it.
