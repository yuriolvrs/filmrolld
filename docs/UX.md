# UX and design rules

The website's look is recorded in [DESIGN.md](../DESIGN.md) (D-31). The image layouts are designed separately, with the `impeccable` skill.

## Flow

1. Get films: upload the export, type a username, or add films by hand.
2. See the image right away, with the default layout.
3. Change layout, size, light or dark, switches, films.
4. Save or share.

One screen. No onboarding, no account, no popups.

## Rules

- The preview is the largest thing on the screen.
- Plain dark page, so the generated image stands out.
- Controls sit where a thumb reaches. Touch targets at least 44px.
- Save is the only primary button.
- Every state is designed: empty, loading, no films this month, unknown username, incomplete month, unmatched poster, bad ZIP, offline.
- An error says what happened and what to do next.
- Export instructions sit next to the upload button, with the direct link to Letterboxd's settings.
- Follow reduced motion settings. Keyboard and screen reader use works.

## Not allowed

These make a site look generated without thought:

- Purple or blue gradients, gradient text, glows, glass blur
- Emoji as icons
- A hero section with a slogan and three feature cards
- Cards inside cards, every corner heavily rounded
- Default font stack chosen by accident, or fonts common in AI-generated design (D-28)
- Decorative animation

## Copy

- Don't assume a phone. People use other devices too, so write "browser", "Downloads folder" or "device".
- Say what a control does in the words the user would use: "Upload export", "Save image".
- No slogans, hype or exclamation marks.
- No em dashes, no "not just X but Y", no lists of three for rhythm.
- Run new interface text through the `humanizer` skill.
- The headline feature is called what it does. No sparkle icons or "AI-powered" badges.

## Required skills

- `impeccable` for any interface or layout design, and an audit before release.
- `humanizer` for user-facing text and documents.
