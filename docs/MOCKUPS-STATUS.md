# Mockups: status at handoff (2026-12-23)

Work stopped at Ravi's request before any mockup page was written. This commit only holds this status file and
Ravi's reference board. The main site (`site/index.html` and everything it uses) was not touched. PR #1 was not merged.

## State (updated 2026-12-23, after build)

| Item | State |
|---|---|
| A Editorial | Built: `site/mockups/a/` |
| B Maison / Boutique | Built: `site/mockups/b/` (arched frames on desktop hero and variety cards) |
| C Earth & Craft | Built: `site/mockups/c/` |
| D Night Orchard | Built: `site/mockups/d/` (deep palm green #143024 and espresso #3a1d0e / #2e170b, no black) |
| 3D variety explorer | Built: one shared component `site/mockups/shared/explorer.js`, used by all four. Five varieties (مضافتی، ربی، پیارم، زاهدی، کبکاب), drag/touch rotate with inertia, slow auto-turn, 0.7 s morph between shapes, three.js r160 self-hosted in `site/mockups/vendor/`, imported only when the dialog first opens, photo fallback without WebGL |
| site/mockups/index.html | Built, links all four with thumbnails |
| Screenshots and boards | `docs/mockups-boards/board-{a,b,c,d}.jpg` (desktop 1440x900 first screen, Pixel 7 first screen, varieties, explorer desktop and mobile) |

Shared files: `site/mockups/shared/base.css` (font, film box, explorer dialog), `shared/hero.js` (film picker, same rules as
the main site), `site/mockups/media/` (stills from the scroll film, bowl crops, thumbnails). The page markup of all four comes
from one content set, so copy is identical across directions; only layout and styling differ.

Not done yet: real-device test (iPhone Safari, Android), MP4 playback check (sandbox Chromium has no H.264, so screenshots
show the poster), English version of the mockups, the other five varieties in the explorer.

## Files in this commit
- `docs/MOCKUPS-STATUS.md`: this file.
- `docs/mockups-ref/ravi-reference-6.png`: Ravi's board of six date-site mockups he likes.

## What was checked (useful for whoever continues)
- Branch head before this commit: 9d1be42 "Remove built-by badge from footer". The old `tools/push.py` in the Hark
  workspace pushes a whole local copy; continue from a fresh tarball of this branch, or only send the new paths.
  Plain `git push` returns 401; use the Git Data API (blobs, tree, commit, ref update).
- Real assets you can use (all in `site/media/` unless noted):
  - Hero films: `hero-wide.{mp4,webm}` (16:9, desktop) and `hero-720.{mp4,webm}` (9:16, mobile); posters
    `hero-wide-poster{,-960}.webp`, `hero-poster-540.webp`, `hero-poster-720.webp`. 16:9: date cluster on the left,
    palm rows on the right, so Persian copy fits on the right. 9:16: cluster in the upper half, sandy path below,
    so copy fits at the bottom.
  - `varieties-1400.webp` (master `media/varieties.jpg`, 1408x768): three wooden bowls on linen. Left bowl: dark
    glossy soft dates. Middle: wrinkled dark brown. Right: round golden dates. Square crops (440 px in the 1400 file):
    left (65,220)-(505,660), middle (485,220)-(925,660), right (900,220)-(1340,660).
  - `luxury-box-1200.webp`: green and gold gift box, dark wood, low light (good for the dark direction D).
  - `export-1400.webp`: cartons on pallets in a warehouse with a container at the loading door (shipping card).
  - `logo-gold-512.webp`: gold palm and crescent line logo with transparency. It can be drawn in any colour with
    CSS `mask-image` (palm green, ivory) so gold stays a hairline accent.
  - Scroll film master `media/scroll-film-original.mp4` (720x1280, 10 s) gives real stills with ffmpeg:
    0.2-1.5 s aerial palm grove (harvest / orchard card), 3.6-4.2 s palm with fruit clusters (harvest card),
    4.8 s close-up of amber dates (could stand in for a Kabkab card), 9.8 s white box with a green tray of dates
    (packaging card).
  - No photo of a single named variety exists. If bowl crops or film stills stand in for named varieties, label
    the section as sample photos (for example «عکس‌ها نمونه‌اند») until Ravi sends real variety photos.
- three.js r160 module (MIT), the same file the site used before 3D was removed, is in old history:
  commit 7990773, `site/vendor/three.module.min.js` (670,681 bytes, md5 4d8e72afd9639e074547992bce6a3de3).
- Contrast pairs already measured (WCAG ratio): date brown #3a1d0e on ivory #f6efe3 is 13.5; on sand #ead9bf 11.1;
  palm #1f4a36 on sand 7.3; muted brown #6a4b36 on ivory 6.9; #6b4630 on sand 6.0; ivory on deep green #143024 12.4;
  #cfc4b2 on #143024 8.3; ivory on espresso #3a1d0e 13.5; #d9c7ad on #3a1d0e 9.3; ivory on palm #1f4a36 8.8.
  Gold #b8913f on ivory is 2.6, so gold can never carry text on light backgrounds.
- WhatsApp is not on the site (`site/js/config.js` has empty phone and whatsapp fields), so do not write a WhatsApp line.

## Remaining spec

### All directions
- One static HTML page each: `site/mockups/a/`, `b/`, `c/`, `d/` (each `index.html`), plus `site/mockups/index.html`
  linking all four. Persian RTL first, Vazirmatn from `../../fonts/Vazirmatn-wght.woff2`, media from `../../media/`.
- Sections: header, product-first hero, feature strip, varieties as photo cards, harvest -> packaging -> export
  photo cards, one trust/export section, footer.
- Hero: the film (16:9 on desktop, 9:16 on mobile, picked with
  `(min-width: 760px) and (min-aspect-ratio: 1/1)`, MP4 first, WebM if H.264 is missing, poster until playing).
  Bold Persian headline with an English subline and two pill buttons (Ravi's references).
- Copy: use the current copy only (`site/index.html` after `docs/COPY-CHANGES.md`). Main lines: «نخلستان طلایی»,
  «خرمای نخل طلایی / Golden Palm Dates», «ده رقم خرما را به سفارش شما درجه‌بندی و بسته‌بندی می‌کنیم؛ خرده، عمده یا
  صادراتی.», buttons «درخواست قیمت» and «دیدن ارقام», «برداشت تازه ۱۴۰۵», «ده رقم، از رطب نرم تا خرمای خشک.»,
  «صادرات در شش گام، از اولین پیام تا تحویل.», «همان چیزی را بار می‌زنیم که در قرارداد نوشته‌ایم.», footer
  «خرمای نخل طلایی. اطلاعات تماس به‌زودی.»
- Feature strip: only facts already on the site or confirmed by Ravi: export, wholesale and retail; clear grading
  (A+, A, B); packaging to order or private label; free samples for wholesale buyers; and «پشتیبانی ۲۴ ساعته» /
  "24/7 support" (Ravi confirmed 24/7 on 2026-12-23).
- Never invent numbers, prices, years, tonnage, certificates, "international standards", "100% natural" or similar.
  Package sizes on the site are unconfirmed drafts: show a placeholder, not the sizes.
- No floating dates, no gold ring, no "built by Hark" badge. Avoid eyebrows over every heading, tracked capitals,
  gradient text and glass panels. Persian letter spacing 0. Body text contrast at least 4.5:1.
- Must look right at 390 px and 1440 px.

### Directions
- **A Editorial** (ivory, date brown, palm green): magazine feel, very large thin Persian display type, generous space,
  full-bleed film, asymmetric grid, thin rules. Gold only as a 1 px rule.
- **B Maison / Boutique**: deep palm green (#143024 / #1f4a36) sections alternating with ivory; products shown like a
  perfume or jewellery house, one product per frame, soft light, gold hairline frames (arched Persian frames planned).
- **C Earth & Craft**: warm sand and date brown, light paper texture, packaging-led, big product photos, rounded soft
  shapes, film inside a large rounded card with a paper panel holding the copy.
- **D Night Orchard** (added by Ravi): dark but never black. Deep palm green and espresso date brown backgrounds, warm
  light, gold as the accent, as close as possible to his dark references (#1, 3, 5, 6 on the board) without becoming
  black and gold. The gift box photo suits this one.
- Ravi's board patterns to fold into all four: rich product hero, a 3 to 4 icon feature strip under the hero, variety
  cards each with a bowl photo and name (مضافتی، پیارم، کبکاب، زاهدی style), photo cards for harvest, packaging
  and shipping, an export block (his references use a globe; no globe asset exists, so use the export photo or a
  simple drawn map, no stock images).

### 3D variety explorer (Ravi, 2026-12-23)
- Clicking or tapping a variety card (or a date) opens that variety in 3D: one large date model, drag or touch to
  rotate, slow auto-turn, with the variety name exactly as on the site and its existing site description.
- Switching variety morphs or animates the model between shapes.
- three.js self-hosted (r160 file above, e.g. `site/mockups/vendor/three.module.min.js`), loaded only when the
  explorer opens, so the page's first load stays light.
- Procedural date models that differ by variety, visual only, no new text claims. Suggested look:
  مضافتی soft, very dark, glossy; پیارم long and slim, amber brown, wrinkled skin; زاهدی golden yellow, drier, matte;
  کبکاب plump amber; ربی elongated and dark. Other site varieties: شاهانی، برحی، مجول، سکری، عجوه.
- Soft studio lighting on the direction's own background. No floating dates elsewhere, no gold ring.
- Mobile: touch rotate, aim for 60 fps, photo fallback when WebGL is missing.
- Ideally one shared component used by all four directions; at least in the strongest one.
- Note: this reverses the earlier "no 3D / three.js" rule for this one component only, on Ravi's request.

### Deliverables still owed
- Push to `feat/luxury-header-static`; check `GET /repos/veloratrade/golden-palm-dates/pages/builds/latest` is
  `built`, then that https://veloratrade.github.io/golden-palm-dates/site/mockups/ answers.
- Playwright Chromium screenshots per direction: desktop 1440x900 first screen and Pixel 7 first screen (after the
  poster shows), plus the explorer open on desktop and mobile, and one board per direction (desktop + mobile + a lower
  section + explorer), max about 2400 px wide, JPG quality about 85. Look at each and fix overflow, Persian joining
  and contrast.
