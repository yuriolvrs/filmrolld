# Decisions

Decided on 2026-12-25 unless noted. To change one, add a new entry that names the old one.

| ID | Decision | Why |
|---|---|---|
| D-01 | Public site, built small on free tiers | Anyone should be able to use it |
| D-02 | Free, no ads | Keeps within non-commercial free tiers |
| D-03 | Output is a shareable image, not a slideshow | The goal is a story or photo dump post |
| D-04 | All diary entries count, with a "reviewed only" switch | |
| D-05 | Rewatches appear each time, marked | It reflects what was watched |
| D-06 | Phone first, desktop works too | Stories are posted from phones |
| D-07 | A few switches, no full editor. Light and dark options | |
| D-08 | ZIP upload ships in version 1 | Heavy watchers need their full month |
| D-09 | The owner decides on evals and testing | |
| D-10 | Version 1 layouts: grid, calendar, contact sheet, film strips, shelf. Others only if easy | |
| D-11 | Users can include or exclude any film | |
| D-12 | One image up to about 60 films, then numbered images | |
| D-13 | Dark by default | Posters stand out better |
| D-14 | No stored usernames or uploads, anonymous visit counts only | |
| D-15 | AI headline is version 2, optional on every layout | The image must be useful without it |
| D-16 | Strictly free models. Compare two or three with evals and pick from results | Owner's budget, and a measured comparison to choose by |
| D-17 | Public GitHub repo later, only after the owner asks | |
| D-18 | Claude is not listed as co-author in commits or pull requests | Owner's instruction |
| D-19 | Name is chosen later and will not contain "Letterboxd" | Avoid looking official |
| D-20 | Both username and ZIP upload. Username gives the last 10 films; users can edit and add films afterwards. No reading of diary pages (2026-12-26) | Feed limit, and Letterboxd's terms. Details below |
| D-22 | Friends can try version 1 by 2026-12-30. Replaces "no deadline" (2026-12-26) | So they can use it before the month ends |
| D-25 | A Share button opens the phone's share menu with the image. The site address is printed on the image, with a "copy link" button for Instagram's link sticker (2026-12-26) | A website cannot officially build an Instagram story with a link by itself |
| D-23 | Host on Cloudflare Pages with a `pages.dev` address, not `workers.dev` (2026-12-26) | Free, and the owner wants to avoid a Vercel address |
| D-26 | The name is Filmrolld, at `filmrolld.pages.dev`. Settles D-19's open choice and D-21 (2026-12-26) | Owner's pick |
| D-27 | Nine version 1 layouts: the five in D-10 plus four ticket looks: black tickets (E), cinema tickets (F), printed tickets (G), cinema hall (H). Replaces D-10 (2026-12-26) | Owner liked all four in `mockups/tickets/index.html` and chose to add them |
| D-28 | No layout uses fonts common in AI-generated design (2026-12-26) | Owner's instruction |
| D-29 | Private GitHub repo `yuriolvrs/filmrolld`, connected to Cloudflare Pages so each push deploys. Made public later, only after the owner asks. Updates D-17 (2026-12-26) | Deploys server code without a terminal |
| D-30 | The export ZIP is read with a short piece of our own code and the browser's built-in decompression, with no library (2026-12-26) | Less to load and nothing to keep updated |
| D-31 | The website looks like a plain, well made dark film app with a green accent ("The usual"). This covers the website only: each image layout keeps its own design (2026-12-26) | Owner's pick from three mockups |
| D-32 | Users can choose each film's poster from TMDB's English and textless posters. The choice lasts until the page is closed, because nothing is stored (D-14) (2026-12-26) | Owner's request |
| D-33 | Website fonts: Limelight for the name only, Libre Franklin for everything else (2026-12-26) | Owner's pick (G1) from two rounds of mockups |
| D-34 | The first screen shows a made-up January Recap in three layouts with different moods: cinema tickets, poster grid, contact sheet (2026-12-26) | Owner liked showing the result and the range of looks |
| D-35 | All four grid mockups become layouts, shown as one group: Clean, Big month, Poster wall, Favorite of the month. Owner's order of preference: Big month, Poster wall, Clean, Favorite (2026-12-26) | Owner likes all four |
| D-36 | Story images keep text and posters clear of the top and bottom, where Instagram puts its own buttons (about 125 px each on 1080x1920) (2026-12-26) | Owner found 250 px too cramped. Instagram publishes no figure for ordinary stories; to be checked with a test story |
| D-37 | In Favorite of the month the user picks the film, and can add their review, edit it, and have it cut off if long (2026-12-26) | Ties happen; owner's request |
| D-38 | Showing the username and the ratings on the image is optional, both on to start. The favorite's review is off until the user turns it on (2026-12-26) | Owner asked for an optional username; a review can be personal |
| D-39 | The favorite is marked in gold, on the image and in its picker. Green stays for stars, ticks and Save (2026-12-26) | Owner compared both; gold reads as "favorite" |
| D-40 | The results page is one scroll: image and layouts, favorite, image options, then films as a row of titled posters with the picked film's details below. Adding or changing a film opens a sheet from the bottom. Short animations, off for reduced motion (2026-12-26) | Owner chose it from mockups |
| D-41 | Every layout titles the image "December 2026 Recap", month and year together (2026-12-26) | Owner's instruction |
| D-42 | Layouts are offered in groups. Grid holds Big month, Poster wall, Clean and Favorite of the month; Cinema tickets is its own group with its own variants, on coloured paper with shuffled colours. Group names to be settled later (2026-12-26) | Owner's instruction |
| D-43 | The cinema tickets are Ticket roll, Stub collection, Loyalty card and Golden ticket. The loyalty card carries a handwritten name and month and always has at least three empty slots. Ticket colours are random per month, with a Shuffle button. The layout picker switches between Grid and Cinema tickets (2026-12-26) | Owner approved the mockups |
| D-44 | Grid group is now Diary, with Headline, Poster wall, Logged and Top pick. The loyalty card moves to its own Video store group. Layout and group names must not use the Letterboxd name, logo, dots or "Four Favorites". The first-screen tickets example is a real Golden ticket (2026-12-27) | Owner's choice |
| D-45 | Layout groups sit in one left-to-right slider. Tapping a group opens its layouts beside it and pushes the others along. Cinema tickets names are still open: Matinee and Shoebox rejected (2026-12-27) | Owner chose this over two rows from the mockups |
| D-46 | The tickets group is called Box office, with Ticket roll, Stub collection and Golden ticket. Ticket roll tickets join side to side in strips, never top to bottom. The group slider keeps a divider between the group and its layouts (2026-12-27) | Owner's choice |
| D-47 | The loyalty card has its own video store look: navy (cream in light) with tape-sleeve stripes, a hard-cornered card titled Loyalty card, and FREE in the last empty slot (2026-12-27) | Owner: it looked too much like Box office |
| D-48 | Lookups are limited to 200 a minute per visitor, counted in memory. Free, and only a speed bump (2026-12-27) | Protect the free allowances before friends get the link |
| D-49 | Favorites, a Diary layout (first called Front row): up to four favorites in a gold-framed row above all the other films, headed Favorites (Favorite when there is one). The four highest rated start picked (2026-12-27) | Owner picked the Front row mockup and wants any number up to four. "Favorites" avoids Letterboxd's "Four Favorites" |
| D-50 | The copy link button is removed; the address stays printed on the image (replaces that part of D-25). The loyalty card has its own lettering, Righteous and Saira Condensed. On Diary images the address is green and heavier (2026-12-27) | Owner: the button was not needed, the card looked like Box office, and the address was easy to miss |
| D-51 | Light Diary images are soft gray (#dfe3e7) with darker small text, not white with light gray (2026-12-27) | Owner: gray on white was hard to read and white too bright |
| D-52 | Diary layouts run Logged, Favorites, Top pick, Headline, Poster wall. Logged is the first one shown (2026-12-27) | Owner's order |
| D-53 | The first screen shows three real images of a made-up January: ticket roll, Favorites (bigger, in the middle) and loyalty card (2026-12-27) | Owner: replace the old sketches |
| D-54 | The footer carries TMDB's logo and the notice wording from its API terms | The terms require both |
| D-55 | Light Box office images are palest kraft (#efe9da), with no ticket shadows (2026-12-27) | Owner: white clashed with the cream ticket ends, and shadows looked cheap |
| D-56 | The video store shelf layout will look like a rental store rack: white uprights, a "New releases" sign and titles on the shelf strips (2026-12-27) | Owner chose it over the wooden shelf |
| D-57 | The Video store group is, in this order, Store rack, Staff pick, Aisles, Tape stack, Receipt and Loyalty card. Tape colours come from each poster and lettering from the film's first TMDB genre. Receipt late fees are $1 for each day since the month ended. Back of box, TV wall, Return bin and the wooden shelf were dropped (2026-12-27) | Owner's choice from the mockups |
| D-58 | The name is set in Limelight with a green F, on the website and in the link preview. The tab icon is that F on a dark tile. The link preview shows the name beside three example recaps with "Your month in films, ready to post." (2026-12-27) | Owner's choice from the mockups; a film-strip F was tried and broke up at small sizes |
| D-59 | On Diary images the address is in the text colour (white on dark, near black on light), still heavier. Replaces the green in D-50 (2026-12-27) | Owner's choice |
| D-60 | Fonts are served from the site itself (`site/fonts`, with their licences), not from Google (2026-12-27) | Fewer outside requests; the owner approved downloading them |
| D-61 | The website stays dark only; no light version (2026-12-27) | Owner's choice. The images still have both themes |
| D-62 | Layouts after version 1's first set: a Modern tickets group (black sideways, black upright, white, phone wallet passes; dark and light change only the background), printed tickets join Box office, and the cinema hall is replaced by looks from outside the screening room. Cinema and Modern tickets are built; printed tickets are not (2026-12-26) | Owner's picks from three rounds of mockups |
| D-63 | Cinema group: Lobby, Marquee (titles only), Ticket counter and Vending machine. Dark and light change what surrounds the object, not the object. The counter and vending machine show the favorite without a review (2026-12-26) | Owner chose all four |
| D-64 | Modern tickets are built: Black wide, Black tickets, White tickets and Wallet, listed between Box office and Cinema. The wallet opens the favorite's pass, without a review. The barcodes are decoration (2026-12-26) | Owner asked to build them |
| D-65 | Each layout group has its own fonts: Diary uses Libre Franklin, Box office League Gothic with Asap Condensed, Modern tickets Barlow Condensed, Cinema Limelight with Anton, Video store Righteous with Saira Condensed, and VT323 for its numbers line, username and link (2026-12-26) | Owner's request. Limelight was for the site's name only (D-33); it now also heads the Cinema images |
| D-66 | The Box office group is renamed Paper tickets (changes the name in D-46) | Owner's choice (2026-12-26) |
| D-67 | The ticket counter's three screens are picked like the Favorites: up to three, in the order tapped. Until then, the three highest rated | Owner: the picker allowed only one (2026-12-26) |
| D-68 | The first screen's examples are Ticket roll, Favorites and Store rack. Long months stay at 60 films per image | Owner's choice (2026-12-26) |
| D-69 | Printed tickets are built in Paper tickets: coloured stock, black-ink posters, a little crooked, shaped like an old admission ticket with scooped corners and a numbered stub at each end. The seat and ticket numbers are decoration, and Shuffle changes the colours | The approved sketch, then the owner's reference photo for the shape (2026-12-26) |
| D-70 | Paper tickets also has Upright stubs: coloured stock, black-ink posters and a tear-off stub with the day. Shuffle changes the colours | Owner picked sketch S1 (2026-12-26) |
| D-71 | Modern tickets also has Poster pass (the date, stars and number on a light stub) and Punched poster (a black ticket with punched ends). Show titles, off by default, adds titles to Punched poster | Owner picked sketches V2 and V4 (2026-12-26) |
| D-72 | A refresh keeps the films, edits and choices in the person's own browser until the tab is closed or Start over is pressed. Nothing is stored on our side (changes D-14 and D-32) | Owner: refreshing lost the uploaded export (2026-12-26) |
| D-73 | Show titles is offered wherever a title sits beside a poster, and each layout remembers its own choice. It starts off on Poster pass, Punched poster, Logged and Favorites, on elsewhere. Past 30 films, Favorites titles only the picks. Black tickets and White tickets are renamed Black upright and White upright | Owner's request (2026-12-26) |
| D-74 | A layout group's picture is three of its layouts fanned out. Tapping the open group closes it and keeps the picked layout | Owner picked mockup G2 (2026-12-26) |
| D-24 | Version 1 of the year recap: 18 story-sized pages and 5 share images, made from the ZIP. Pages and build plan in `docs/YEAR-RECAP.md`. A film's latest rating is the only one counted. A new release goes by its cinema date (2026-12-27) | Owner chose the pages from mockups |
| D-75 | The year recap's first version has AI pages. Changes D-15 for the recap; the monthly AI headline stays version 2, and D-16 still applies. If the model test runs long, the recap comes out after New Year (2026-12-27) | Owner's choice |
| D-76 | A line quoted from a review is copied word for word, with "…" on any side where the review goes on (2026-12-27) | Owner's instruction |
| D-77 | People reach the year recap from a card on the results page, shown after the upload. With only a username, the card asks for the ZIP (2026-12-27) | Owner picked mockup A |
| D-78 | The year recap is called 2026 Rewind. The card reads "Your 2026 Rewind is ready!" with "2026 Rewind" in green (2026-12-27, changed 2026-12-28) | Owner's pick: short, a film word and a familiar kind of recap |
| D-79 | 2026 Rewind is a film reel: black film frames with sprocket holes that move up and down, each with its own movie object and no orange. It adds frames for time watched, your composer, your ratings and "Now showing", which opens the 2026 releases (2026-12-27) | Owner's choice from mockups, with their changes |
| D-80 | Each Rewind frame animates what it shows, for under 5 seconds, then stops. The reel follows a finger up and down. With animations turned off on the device, frames appear finished and change with a short fade. The longest review is typed onto a phone screen, not a paper script (2026-12-27) | Owner's request; respecting the device setting is common web practice |
| D-81 | The Rewind releases part adds three frames: Day one (films seen the day they came out), your hidden gem (least rated on TMDB among your five-star films) and most seen actor. The awards frame shows the faces of directors and actors, with the film named under them (2026-12-27) | Owner's choice from mockups |
| D-82 | Rewind choices are made while viewing, by tapping a slot or "Edit picks", with a search and each film's year. The month films and top 10 start filled in; favorites and awards start empty. Favorites need all four to save, awards at least one. Actor of the year lists the actor's 2026 films from TMDB, watched or not (2026-12-28) | Owner asked how choosing works and to build it; the films list is their request |
| D-83 | 2026 Rewind is on for everyone who uploads their export, before the phone checks (2026-12-28) | Owner's call: nobody should need a special link |
| D-84 | The Rewind opens on a film countdown that turns into the Filmrolld 2026 Rewind title, and ends on a ticket to post. The ticket shows the four favorites, or four random five-star films until all four are picked (2026-12-28) | Owner's pick from the start and end mockups |
| D-85 | The Rewind has soft lo-fi music and an effect for each page, timed to its animation, on by default, with mute buttons that remember. Sounds are made in code, except the camera flash, drum roll, applause and spotlight switch, which are free recordings. Music and effects are muted separately (2026-12-28) | Owner's picks from the sound test page |
| D-86 | Bingo is now "The big 16": every poster starts in colour and the unseen ones turn grey after the last stamp. Favorites and awards stay still and quiet until something is picked. No sound for changing pages or saving; the camera flash belongs to the Most seen actor photo (2026-12-28) | Owner's feedback on the first sounds |
| D-87 | Top 10 shows number one in a bulb-lit case, two to four as posters on a strip of film and five to ten as end credits, counted down from the bottom (2026-12-28) | Owner picked mockup C; posters for the top four |
| D-88 | Bingo is renamed Sweet 16 (replaces the name in D-86). The ticket's four films can be changed. Title lists skip a leading The, A or An; director and performer lists sort by the person's name (2026-12-28) | Owner's feedback |
| D-89 | People without Letterboxd can add their films by hand, from a quiet link under the username box. The list starts empty, offers the past 12 months, and the search stays open until Done. No year recap for a hand-made list (2026-12-28) | Owner asked for it for people without Letterboxd |
| D-90 | The monthly recap also saves as a square (1:1). In square, Favorites puts the stars on the posters past 20 films, and Staff pick drops the other films' stars past 31 films. The share images will come in Story, Post and Square too (2026-12-28) | Owner asked for it |
| D-91 | Sizes are picked from three tiles, each showing the shape, its name and its ratio. The share images use the Rewind's film reel look (replaces the colors in the earlier share mockups) (2026-12-28) | Owner found Story and Post unclear; asked for the Rewind theme |
| D-92 | Six share images, replacing the five in D-24: the year, top four, people, month by month, ratings and awards. The awards card holds best film, director, performance, screenplay and cinematography. Pictures are shown whole, with no words over them (2026-12-28) | Owner picked from mockups and dropped the favorites version of card six |
| D-93 | Rewind and its share images: Limelight for titles, Archivo (wide, 800) for numbers and names, Instrument Sans for the rest. The website itself keeps D-33 (2026-12-28) | Owner found Anton and Libre Franklin too basic, and picked this blend from several rounds of mockups |
| D-94 | The share images are the Rewind's last page: a menu for which image, the three size tiles under it, and Save. The awards image uses the awards page's picks. Its year image lists the five highest rated films, rewatches first on a tie (2026-12-28) | Fits the viewer that is already there; no second place to pick awards |
| D-95 | The share images are their own screen after the last Rewind page, not a page of the reel: app colours, no film strip or progress bar, images side by side scrolling left to right, with Replay. Controls follow Spotify Wrapped on both screens: back arrow top left, white pill to save, round Next button with its name. Replaces the layout in D-94 (2026-12-28) | So nobody mistakes the images for more of the Rewind |
| D-96 | On PC (72rem and wider) the results page does not scroll. Three columns: layouts listed down the left under a "Layouts" heading, the image, then favorite, image options and films, with Save below them. Posters wrap into grids and a film's details open under its row. Narrower windows get the phone layout. Changes D-40 on PC only (2026-12-28) | Owner chose it from three mockups; the page and poster rows were hard to scroll with a mouse |
| D-96 | The Rewind page fills the screen, with the progress bar, page menu and buttons laid over the bands it leaves empty for Instagram (D-36). Back is on the left, Next on the right (2026-12-28) | Bigger pages, controls where nothing is drawn |
| D-97 | On the save screen: the title is "Save your 2026 Rewind images" under the site's wordmark; the year image's five films, the top four (the top of the Top 10) and the awards can be changed; a Share button shows where the browser can share pictures (2026-12-28) | Owner's requests; Share matches the month page (D-25) |
| D-98 | Once someone reaches the save screen, the same upload opens there next time. The browser keeps only a short fingerprint of the upload for this, after the tab is closed too. Picks are kept until the tab is closed, like other choices (D-72) (2026-12-28) | Owner's request |
| D-99 | The Rewind ends out loud: the ticket says "Thanks for watching", and moving on from it shows "The end" for a moment before the images come up (2026-12-28) | Owner: make it obvious the Rewind is over |
| D-102 | The first screen and the link preview show, left to right, the January Favorites recap, the 2026 Rewind year image (bigger, in front) and the January ticket roll, all made up. Its films are 2026's best known, weighted to Letterboxd's popularity order, with IMDb and box office as checks. The year image replaces the Store rack (2026-12-28) | Owner: the examples should show the year too, like Spotify Wrapped; picked from mockups |
| D-103 | In the Rewind, a tied place can be changed with Edit or a tap on the name: most watched and highest rated directors and actors, composer, most seen actor, longest run and busiest day; a choice that exists because of a tie is labelled "(Tied)". Tied means the same film count (or the same average, for highest rated). The posters under a highlighted person can be swapped for any of their watched films. The share images follow tied people, runs and days, and those can be changed on the save screen too; no share image shows the posters (2026-12-29) | Owner: wanted to put a tied director in the top 3 and to choose the films shown |
| D-104 | The "Who I watched" share image becomes "Favorite faces", "From everything I watched in 2026": up to three favorite actors and directors from any film watched that year, whenever it came out. Number one shows three films, the others one. It starts with the most watched and every person and film can be changed. Changes the people image in D-92 (2026-12-29) | Owner picked the layout and wording from mockups |
| D-105 | Sweet 16 is the 16 films of 2026 at the top of Letterboxd's popularity order, copied by hand from a screenshot the owner took on 2026-12-29. Replaces the 16 with the most votes on TMDB (2026-12-29) | Owner: friends use Letterboxd, and the TMDB list missed December's big releases |
| D-106 | "Now showing" is a break between two halves: red curtains open quickly on "Part two, Now showing 2026" and the count of this year's releases, with no film holes down the sides and no poster grid (2026-12-29) | Owner picked from mockups over a marquee sign and posters spelling 2026 |
| D-107 | The "Your composer" page is removed from the Rewind. Changes D-79 (2026-12-29) | Owner's call: the most niche of the pages |
| D-108 | The Rewind's first half runs: Start, film wall, a film a month, numbers, time, actors, directors, ratings, five stars, longest review, favorites, then Now showing and this year's releases (2026-12-29) | Owner's call |
| D-109 | The Rewind and share images work with very few films: favorites asks for as many as you have, up to four; the top list starts at one film; titles, counts and layouts follow (2026-12-29) | Owner: some people watched fewer than 10 films released in 2026 |
| D-110 | In the Rewind, pickers mark what is already picked with its number, and a film chosen twice moves or swaps. The favorites, ticket, year image, Top 10 and Best film pickers group films by star rating, highest first, A to Z inside each (2026-12-31) | Owner's request: less confusion, best films easier to find |
| D-111 | The Wallet layout is removed from Modern tickets. Changes D-62 and D-64 (2027-01-01) | Owner's call |
| D-100 | Anything editable gets a green "Edit" button with a pencil, beside Save, on Rewind pages and on the save screen (2026-12-28) | Owner picked option A: the pencil circle was easy to miss |
| D-101 | "Get your films" is a numbered path: open Letterboxd, press export, upload. It says the Letterboxd app cannot export and offers to copy the link if the app opens. The username form folds under one line (2026-12-28) | Owner: people tried to export from the app; picked option A from three mockups |

## Why D-20

Letterboxd's public feed returns at most 10 films (7 public accounts checked on 2026-12-25, plus up to 10 lists that share the feed). Earlier planning assumed about 50.

| Option | Result | Cost |
|---|---|---|
| A. ZIP is the main path. Username is a quick preview of the last 10 films | Complete months, within Letterboxd's intended access | One extra step: request and upload the export |
| B. Read public diary pages | Username gives the full month | Against the terms (below). Letterboxd also challenges automated requests, and we will not work around that |
| C. Apply for the official API | None for now | Closed to us (below) |

Checked on 2026-12-26:

- The [terms of use](https://letterboxd.com/legal/terms-of-use/) forbid robots, scrapers and other automated extraction except where the terms authorize it.
- The [API page](https://letterboxd.com/api-beta/) says access is not being granted for personal projects, visualization projects or LLM-related use. It names the export and the RSS feed as the ways to get your data.
| D-112 | Paper tickets, Modern tickets, Cinema and Video store each get a Favorites layout with up to four picks, shared with the Diary Favorites picks (2027-01-01) | Owner picked the mockups |
| D-113 | Store rack matches the Video store Favorites unit, Store rack and Aisles stand on a store carpet, and Libre Franklin replaces VT323 in every Video store layout, the receipt included. Changes D-65 (2027-01-01) | Owner's call |
| D-114 | In a Post, Paper and Modern tickets Favorites put six other films in one row and seven or more in two or more; Cinema Favorites uses smaller premieres and two larger rows. The Square Video store Favorites may use one shelf row. Aisles drops the names, and thins the yellow band, when they would be unreadable (2027-01-01) | Owner picked from mockups |
| D-115 | The video store shelf sign says "Just returned" instead of "New releases", since the films on it are not new (2027-01-01). Changes D-56 | Owner's call |
| D-116 | The sign on the Video store favorites and Store rack shelf is a "Filmrolld Video" logo of our own design. Aisles keeps "Just returned" when ratings are off. Changes D-115 (2027-01-01) | Owner picked from mockups |
