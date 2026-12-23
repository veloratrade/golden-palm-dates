# Design review, December 2026

The finished page was reviewed with two open tools and polished. The palette, fonts and brand name stayed the same.
The copy was rewritten only where it read as machine-written (every change is listed in docs/COPY-CHANGES.md).

## Tools and credits

- **Unslop** by Damir Sokolovsky (@heydamir), https://github.com/heydamir/unslop, licensed CC BY 4.0.
  We used its audit list (signs of slop) and its passes: spacing, color, type, layout, details, motion, and its
  right-to-left rules. No Unslop code or assets are copied into the site.
- **Hallmark**, https://github.com/Nutlope/hallmark, MIT licence (c) 2026 Hallmark contributors.
  We ran its linter `sloplint.mjs` (static and rendered in Chromium) on the Persian and English page. No Hallmark
  theme, code or assets are in the site.
- **Hairline** (MIT, https://github.com/lucasmarkes/hairline) was looked at and not used. Its 33 figures are
  tech objects (keyboards, servers, terminals). None of them is a palm, a crate or a ship, and a hand-drawn line
  figure would have been decoration.
- Astryx and 21st.dev were skipped: both need React (and 21st.dev an account). This site is static HTML.

## What changed

- **Spacing.** Every gap, padding and margin is on the 4px grid (55 values moved by 1 to 2px). One section rhythm:
  `clamp(48px, 7vw, 96px)` above each section, up from 72px. The export steps use the same 40px column gap as the
  other multi-column blocks.
- **Hero.** On a 1440x900 screen the hero is now one screen; before, the scroll cue sat 43px under the fold.
  Copy padding is smaller and the Persian headline tops out at 104px on screens up to 960px tall.
  The three.js medallion, the orbiting 3D dates and three.js itself were removed at the owner's request.
- **Persian letters.** The Persian eyebrows had 0.04em letter spacing. Persian letters join, so any spacing
  pulls them apart. It is now 0.
- **States.** Every focus ring is palm green (ivory on the dark green bands). Before, the gold rings were 1.6:1 to
  2.7:1 against the background. Buttons scale down a little when pressed. The option chips in the form have a
  focus ring.
- **Form.** Field borders reach 3:1 against the card (were 1.42:1). The option chips were drawn as a pill inside a
  pill (the CSS styled the inner language spans too); now there is one pill each.
- **Controls.** The small "Quote …" buttons on the variety cards are 44px tall (were 30px), big enough to tap.
- **Motion.** The header shrinks with transform and opacity only, no height, width or font-size animation.
  The scroll cue runs three times and stops instead of looping forever. The ivory glow that sat behind the
  removed medallion is gone.
- **Robustness.** `overflow-x: clip` on html and body. The announcement messages are visible without JavaScript.
  The film's screen width comes from its frame, not from `100vw`.

## Left as suggestions for the owner

These tools recommend them, but they would change the look or the brand, so they were not applied:

1. Eyebrows above headings, and tracked capitals (`IRANIAN DATES, ORCHARD TO PORT`, `GOLDEN PALM · EST. IRAN`,
   `G O L D E N  P A L M`). Both tools call these AI tells. Option: sentence case without tracking for the English
   eyebrows; the lockup tagline can stay as part of the logo.
2. Gradient (metallic) text on the headline and section headings. Both tools prefer solid palm green.
3. Heading weights 800 and 900. Unslop suggests 500 to 600 and size for hierarchy.
4. Hero has five text blocks before the buttons (eyebrow, headline, name line, subline, plus the price card below).
   Hallmark suggests headline, one sentence and the buttons; the name line or the price card could move down.
5. Eleven sections and about 820 words. Hallmark suggests six to nine sections; for example, merge "Why us" into
   the export steps, or the grades table into the varieties.
6. Glass header (blur) and glass cards, the soft radial tints on the page background and the export band, and the
   hover tilt on photo cards. Unslop calls these decoration; they are part of the approved look.
7. The stamp «برداشت تازه ۱۴۰۵». Kept, as agreed.

## Not changed on purpose

- Colors are still written as literals in places instead of tokens (Hallmark rule 48). It has no visual effect.
- The Hallmark "stamp" comment (rule 20) belongs to pages Hallmark builds; this page was not built with Hallmark.
- `.x-film` keeps its full-bleed `100vw` breakout, which is safe now that html and body clip horizontal overflow.
- The hidden-until-JavaScript states are already scoped under `.x-js`, which an inline script adds. With
  JavaScript off, everything is visible.
- The video has no `poster` attribute because the poster is the `<picture>` under it, picked per device.
