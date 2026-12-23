# Handoff for the next agent — Golden Palm Dates / نخلستان طلایی

Written 2026-12-23 17:40 (Asia/Tehran). Owner: Ravi. Reports to Ravi in **Persian**.

## Where things are
- Repo: `veloratrade/golden-palm-dates` (PUBLIC). Work branch: **`feat/luxury-header-static`**. **PR #1** open, **not merged** — never merge to `main` or publish to a real domain without Ravi's explicit yes.
- Live preview (GitHub Pages from the work branch, root): https://veloratrade.github.io/golden-palm-dates/site/ — every push to the branch redeploys in ~1–2 min (check `GET /repos/veloratrade/golden-palm-dates/pages/builds/latest` until `built`).
- Branch head at handoff: `60e2de5` (WIP mockup notes) ← `9d1be42` (removed "built by hark" badge) ← `b646799` (polish + copy + 3D removal) ← `c4d4d0c` (hero film fix) ← `eccdbbf` (hero film + scroll motion) ← `7990773` (deploy-ready static site).
- Site code: `site/index.html`, `site/css/`, `site/js/` (form settings in `site/js/config.js`), `site/media/` (hero films `hero-wide*` 16:9 and `hero-tall*` 9:16 as MP4 H.264 Main + WebM, posters; scroll-film frame sets 16:9 and 9:16).
- Docs to read first: `README.md`, `docs/HANDOFF.md`, `design-skills/`, `DEPLOY.md`, `docs/COPY-CHANGES.md` (39 copy rewrites, before→after), `docs/DESIGN-REVIEW.md` (Unslop/Hallmark audit + suggestions waiting on Ravi), `docs/MOCKUPS-STATUS.md` (full spec of the next task), `docs/mockups-ref/ravi-reference-6.png` (Ravi's reference board).
- Old three.js file (only for the 3D variety explorer): commit `7990773`, `site/vendor/three.module.min.js`.

## Ravi's rules (all still active)
1. No invented numbers, years, prices, certificates, tonnage, origins or claims. Placeholders where real data is missing.
2. Palette: ivory/sand, date brown, palm green; gold only as a thin edge accent. **No black-and-gold.** (For a dark direction use deep palm-green / espresso brown, never black.)
3. Don't change the approved look without asking; one question at a time.
4. Branch + PR only; never merge to main or publish without approval.
5. After two loops on the same error, stop and report.
6. Desktop = 16:9 media, mobile = 9:16 media, for every video/animation.
7. Hero film must play for everyone (no poster-only mode for slow connections / reduced motion).
8. No floating 3D dates, no gold ring/medallion in the hero. No "built by …" badge.
9. Copy must not read as AI-written (no stacked adjectives, clichés, passive bureaucratic Persian, "می‌باشد").

## Confirmed facts from Ravi
- The business offers **24/7 customer support** (پشتیبانی ۲۴ ساعته).
- Hero films are Ravi's own (16:9 and 9:16).

## Done
- Luxury header, mobile fixes, static deploy-ready site, self-hosted fonts.
- Hero background film (16:9 desktop ≥760px, 9:16 portrait), ping-pong seamless loop, plays for all, MP4 first.
- Scroll animations on lower sections (reveals, parallax, gold line along export steps), scroll film with per-device frame sets.
- Gold medallion, orbiting 3D dates and three.js removed from main page.
- Unslop/Hallmark polish (4px spacing grid, hero fits 1440×900, focus outlines, 44px taps, Persian letter-spacing fix). Sloplint browser fails FA 17→2, EN 18→3.
- 39 copy rewrites (no new facts).
- Load (Pixel 7, slow 4G): ~1.9 s load, LCP ~1.6 s, CLS 0.

## Next task (not started) — see docs/MOCKUPS-STATUS.md for full spec
Build 4 design-direction mockups under `site/mockups/{a,b,c,d}/` + `site/mockups/index.html`, using real repo assets and current copy, inspired by Ravi's reference board (product-first hero with bowl of dates, icon feature strip, variety cards, harvest → packaging → export photo cards):
- A Editorial, B Maison/Boutique, C Earth & Craft, D Night Orchard (dark palm-green/espresso, gold accent, not black).
- **3D variety explorer**: tap a date/variety card → that variety (مضافتی، ربی، پیارم، زاهدی، کبکاب … names exactly as on site) opens as a large rotatable 3D date (drag/touch + slow auto-turn), name + existing description, morph between varieties; three.js self-hosted and lazy-loaded only on open; photo fallback without WebGL. Visual-only differences per variety, no new text claims.
- Deliver screenshots (desktop 1440×900, Pixel 7) and one board per direction; verify live on Pages.
- Push method: GitHub REST Git Data API adding only new/changed files on top of the current head (don't push a whole stale local copy — it would undo later commits).

## Still open for Ravi
- Real brand name, phone/WhatsApp, address; confirm figures/grade units; package sizes (500 g, 1 kg, 5 kg, 10 kg unconfirmed); real photos of each variety (until then, label variety photos as sample).
- Form inbox (email vs Formspree/Web3Forms) and final host (GitHub Pages vs Cloudflare Pages).
- OK to mirror the 16:9 film for English on desktop?
- Suggestions in docs/DESIGN-REVIEW.md (eyebrows, spaced capitals, metallic headline, heavy weights, hero text blocks, 11 sections, frosted glass).
- Delete the unused empty repo `veloratrade/golden-palm-preview`?
- Rotate the GitHub token that was pasted in chat.

## Not testable so far
Real iPhone Safari / real Android devices, MP4 playback (sandbox Chromium can't play H.264), filtered Iranian connections.
