# Roadmap

This file answers "where are we at", "what's next" and "what's left". Update it in the same change as the work.

## Status

- Now: planning documents written. No code yet.
- Next: stage 0.
- Target: friends can try it by 2026-12-30.
- Waiting on the owner: claiming `filmrolld.pages.dev`, then a TMDB API key.

## Stage 0: prove the data

- [x] Owner decides D-20 (what the username path does)
- [x] Owner provides an export ZIP (keep it out of git)
- [x] Confirm the CSV columns
- [x] Owner decides D-23 (hosting: Cloudflare Pages)
- [ ] Get a TMDB key, read the terms, check posters can be drawn on a canvas and exported
- [ ] Deploy a test function and confirm the feed can be fetched from the host

Done when: we know both input paths work, or what has to change.

## Stage 1: films in

- [ ] Parse the ZIP and the feed into one film list, with tests
- [ ] Match films to posters
- [ ] Month selection, "reviewed only", rewatch marks, film picker, edit and add films
- [ ] Export and upload tutorial

Done when: the owner's current month lists correctly.

## Stage 2: first image

- [ ] Choose the visual identity with the owner, record it in `DESIGN.md`
- [ ] Poster grid and contact sheet, both sizes, dark and light
- [ ] Split into numbered images past about 60
- [ ] Save, share menu, copy link, address on the image (D-25)

Done when: the owner would post it.

## Stage 3: the rest of the layouts

- [ ] Calendar
- [ ] Film strips
- [ ] Video store shelf
- [ ] Ticket looks: cinema hall, cinema tickets, then black and printed tickets
- [ ] Optional hours and top genre

## Stage 4: release version 1

- [ ] All states and error messages
- [x] Pick the name: Filmrolld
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
