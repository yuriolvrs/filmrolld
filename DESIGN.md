# Website look

Chosen by the owner on 2026-12-26 (D-31). This covers the website only. Each downloadable image layout has its own design, decided separately.

The idea is a plain dark film app, done cleanly, so posters and the finished image stand out.

| Role | Colour |
|---|---|
| Page | `#1b2026` |
| Gap between sections | `#07090b` |
| Controls | `#242b33` |
| Control borders and picker outlines | `#6b7989` |
| Text | `#e8ecf0` |
| Secondary text | `#aab4bf` |
| Accent: focus ring, ticks, links, rating stars, Save button | `#35d17c` |
| Favorite marker only (D-39) | `#f2b632` |

- The name: Limelight, with the F in the accent green and the rest in the text colour. The tab icon is that F on a dark tile (D-58).
- Fonts: Limelight for the name only. Libre Franklin 400, 600, 700 and 800 for everything else (D-33). The example pictures use their own layout fonts.
- The Rewind has its own fonts: Limelight for titles, Archivo wide for numbers and names, Instrument Sans for the rest (D-93).
- Controls: 8px corners, at least 44px tall, standard browser behaviour.
- Posters: 4px corners.
- Results page (D-40): sections are blocks with a dark gap between. Screens under 72rem stack them. Wider screens have three columns: a Layouts list, the image, then the sections (D-96); the page does not scroll, only the outer columns do, and posters wrap into grids. Save stays at the bottom of the screen.
- Size and Theme are text choices with a green underline on the selected one.
- Save is the only filled button.
- First visit: the name, one sentence, then "Get your films" as three numbered steps joined by a green-circled line (open Letterboxd, press export, upload in a dashed green box), with the username form folded under one line (D-101). A made-up January Recap in three layouts sits beside them on wide screens and above them on narrow ones (D-34). Once films load, only the results page shows.

The mockup it came from is `.impeccable/mocks/decision/canon.html`, kept out of git.
- Rewind controls: back arrow top left, one white pill for saving, a green Edit pill beside it when something can be changed, round buttons with their names. The save screen uses the app's colours, never the film strip (D-95).
