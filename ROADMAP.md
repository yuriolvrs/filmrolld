# Roadmap

This file answers "where are we at", "what's next" and "what's left". Update it in the same change as the work.

## Status

- Now: live at filmrolld.pages.dev with five Diary layouts, five Paper tickets (the two newest, and Poster pass and Punched poster in Modern tickets, not yet tried on a phone) and six Video store layouts. Four Cinema layouts are live too. Four Modern tickets layouts are live too, and each group has its own fonts (D-65). Neither Cinema nor Modern tickets has been tried on a phone. The owner confirmed saving works, and sharing works on iPad Safari (2026-12-27).
- Next: the remaining layouts. Also open for release: the test plan (the design audit is done). 2026 Rewind (D-24, the year recap) is being built early: 6 pages work behind `?rewind` in the address, committed and pushed as work in progress. The film reel look and its animations (D-79, D-80) are built on this computer, not committed yet. Next: the releases pages that follow "Now showing", and the share images.
- Target: friends can try it by 2026-12-30.
- Waiting on the owner: nothing now. For the year recap: a Cloudflare sign-in for the model test.

A refresh now keeps the uploaded films until the tab is closed (D-72); live. The first screen also takes a dragged ZIP and has a clearer username field; neither is tried on a phone. A Show titles switch on most layouts and the ticket counter overlap fix are live, not yet tried on a phone.

## Stage 0: prove the data

- [x] Owner decides D-20 (what the username path does)
- [x] Owner provides an export ZIP (keep it out of git)
- [x] Confirm the CSV columns
- [x] Owner decides D-23 (hosting: Cloudflare Pages)
- [x] Get a TMDB key, read the terms, check posters can be drawn on a canvas and exported
- [x] Deploy a test function and confirm the feed can be fetched from the host (live, 2026-12-26)

Done when: we know both input paths work, or what has to change.

## Stage 1: films in

- [x] Parse the ZIP and the feed into one film list, with tests
- [x] Match films to posters
- [x] Choose a different poster for a film (D-32)
- [x] First-visit screen: upload first, with the export steps open (owner to review)
- [x] Example on the first screen: a made-up January Recap in three layouts (D-34)
- [x] Replace those example sketches with real output (D-53)
- [x] Month selection, "reviewed only", rewatch marks, film picker, edit and add films
- [x] Export and upload tutorial (owner checked the steps on a phone)

Done when: the owner's current month lists correctly.

## Stage 2: first image

- [x] Choose the website's look with the owner, record it in `DESIGN.md` (D-31)
- [x] Grid: four layouts chosen as one group (D-35)
- [x] Grid: owner approves the revised mockups (story safe areas, favorite picker and review)
- [x] Results page redesigned and built (D-40), gold favorite (D-39)
- [x] Grid layouts in both sizes, dark and light, with username and ratings optional
- [x] Split into numbered images past about 60 (grid; layout tested, not seen with a real 60+ month)
- [ ] Save, share menu, address on the image (D-25, D-50): saving works; sharing works on iPad Safari, not on Android Firefox, which cannot share images from a website (the app says to save instead). Android Chrome not tried
- [x] Confirm the story margins with a test story (D-36)

Done when: the owner would post it.

## Stage 3: the rest of the layouts

- [ ] Film group: contact sheet, strips across, strips down (make each clearly different)
- [ ] Calendar, dark and light (own group or a Diary variant: not decided)
- [x] Video store shelf (Store rack), tape stack, receipt, staff pick and aisles (D-57)
- [x] Cinema tickets group: ticket roll, stub collection, loyalty card, golden ticket (D-42, D-43)
- [x] Modern tickets group: black wide, black, white, wallet (D-64); not yet tried on a phone
- [x] Paper tickets: printed tickets with black and white posters (D-69); not yet tried on a phone
- [x] Cinema group: lobby, marquee, ticket counter, vending machine (D-63); not yet tried on a phone
- [ ] Optional hours and top genre

## Stage 4: release version 1

- [x] All states and error messages
- [x] Tab icon, green F in the name and link preview (D-58)
- [x] Pick the name: Filmrolld
- [x] Rate limit the lookup functions (D-48)
- [x] Serve the fonts from the site itself, not from Google (D-60)
- [x] Switch the Cloudflare output directory to `site` (owner, in the dashboard)
- [x] Attribution and "not affiliated" text (D-54)
- [ ] Full test plan, `impeccable` audit
- [x] Deploy, visit counts (Cloudflare Web Analytics, switched on by the owner)
- [ ] Public GitHub repo, when the owner says so

## Stage 5: AI headline (version 2)

- [ ] Owner gives good and bad examples
- [ ] Check official free tier limits
- [ ] Build the test set and checks
- [ ] Compare models, pick one
- [ ] Add the optional headline with its limits and fallback
- [ ] Meet the pass bar, release

## Stage 6: for the resume

- [ ] README with screenshots, the model comparison and measured results

## Year recap (version 1)

Plan and page list: `docs/YEAR-RECAP.md`. The card only shows with `?rewind` in the address until the recap is finished.

- [x] Owner picks the pages (D-24, D-75)
- [x] Owner decides how people reach it: a card on the results page (D-77)
- [x] Owner picks the name: 2026 Rewind (D-78)
- [ ] Compare two or three free models on the owner's reviews, pick one (D-16)
- [x] Year numbers and film details
- [x] Card and page viewer, hidden behind `?rewind`
- [ ] The 13 pages without AI (done: film wall, numbers, time watched, directors, actors, composer, longest review, five stars, ratings, "Now showing". Left: film a month, favorites, top 10, tier list, hot takes, ballot, bingo)
- [x] Film wall: the month by month view
- [ ] The 5 share images
- [ ] The 5 AI-section pages, the "allow AI" choice and the fallbacks
- [ ] Owner checks on a phone, release

## Later, only if easy

- [ ] Rating tiers (owner likes the tier list look)
- [ ] Top 9, bingo (low priority)
- [ ] Front page, with the AI headline
- [ ] Constellation (lowest priority)
- [ ] Headline tones
