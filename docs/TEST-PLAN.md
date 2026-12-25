# Test plan

A stage in [ROADMAP](../ROADMAP.md) is done only when its tests pass.

## Automated

- ZIP and CSV parsing: commas, quotes and line breaks in reviews, missing ratings, rewatches, empty month, wrong file.
- Feed parsing: lists skipped, missing fields, unknown user.
- Month rules: default month on day 7 and day 8, January looking back at December.
- Counts and averages: rewatches, unrated films, excluded films.
- Splitting: 0, 1, 32, 60, 61 and 150 films. Every included film appears once.
- Headline: see [EVALS](EVALS.md).

## Visual

Each layout, in both sizes and both colour options, with 1, 9, 32, 60 and 100 films, long titles, non-Latin titles and missing posters.

## On real devices

- Save and share on an iPhone (Safari) and an Android phone (Chrome).
- Post a saved image to an Instagram story and check nothing is cut off.
- The in-app browser inside Instagram, since shared links open there.

## Before release

- `impeccable` audit for accessibility and performance.
- Owner makes their own month start to finish and would post it.
- Privacy check: no usernames or uploads in logs or storage.
