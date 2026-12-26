# Roadmap

This file answers "where are we at", "what's next" and "what's left". Update it in the same change as the work.

## Status

- Now: the app is live at filmrolld.pages.dev with four grid layouts and the new results page (D-40). The four cinema ticket layouts (D-42) are built and pushed to the live site. The owner confirmed saving works (2026-12-26); sharing is not yet tried on a phone.
- Next: try the latest changes on the live site. The first screen still shows a contact sheet, which does not exist yet.
- Target: friends can try it by 2026-12-30.
- Waiting on the owner: trying the live site on a phone.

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
- [ ] Replace those example sketches with real output once the layouts exist (tickets one done; poster grid and contact sheet left)
- [x] Month selection, "reviewed only", rewatch marks, film picker, edit and add films
- [ ] Export and upload tutorial (written; the steps still need checking on a real phone)

Done when: the owner's current month lists correctly.

## Stage 2: first image

- [x] Choose the website's look with the owner, record it in `DESIGN.md` (D-31)
- [x] Grid: four layouts chosen as one group (D-35)
- [x] Grid: owner approves the revised mockups (story safe areas, favorite picker and review)
- [x] Results page redesigned and built (D-40), gold favorite (D-39)
- [ ] Agree the look of the contact sheet image (owner: make it obvious that it is a recap of a month)
- [x] Grid layouts in both sizes, dark and light, with username and ratings optional
- [ ] Contact sheet, both sizes, dark and light
- [x] Split into numbered images past about 60 (grid; layout tested, not seen with a real 60+ month)
- [ ] Save, share menu, address on the image (D-25, D-50): saving works; sharing works on iPad Safari, not on Android Firefox, which cannot share images from a website (the app says to save instead). Android Chrome not tried
- [ ] Confirm the story margins with a test story (D-36)

Done when: the owner would post it.

## Stage 3: the rest of the layouts

- [ ] Calendar
- [ ] Film strips
- [ ] Video store shelf
- [x] Cinema tickets group: ticket roll, stub collection, loyalty card, golden ticket (D-42, D-43)
- [ ] Ticket looks still left: cinema hall, black and printed tickets
- [ ] Optional hours and top genre

## Stage 4: release version 1

- [ ] All states and error messages
- [x] Pick the name: Filmrolld
- [x] Rate limit the lookup functions (D-48)
- [ ] Serve the website font from the site itself, not from Google
- [ ] Light option for the website, if wanted
- [x] Switch the Cloudflare output directory to `site` (owner, in the dashboard)
- [ ] Attribution and "not affiliated" text
- [ ] Full test plan, `impeccable` audit
- [ ] Deploy, visit counts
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

## Later, only if easy

- [ ] Receipt, rating tiers, constellation, front page, mosaic, carousel dump, bingo, top 9
- [ ] Headline tones
- [ ] Whole-year recap, if D-24 is approved
