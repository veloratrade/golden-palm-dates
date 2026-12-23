# نخلستان طلایی — Golden Palm Dates

Luxury bilingual (Persian RTL / English) website for a date (خرما) business: retail, wholesale, export and import.
Brand name «نخلستان طلایی / Golden Palm» is a working name.

## What's here
- `site/index.html` — the last published, working build (single self-contained file, ~4.8 MB: images and the 80 scroll-film frames are inlined). Open it in a browser.
- `src/index.unfinished-header-edit.html` — source at the moment a header redesign was stopped mid-way (may be broken; reference only). Loads `film-frames.js` and images by relative path.
- `src/film-frames.js` — `window.FILM_FRAMES`: 80 WebP data-URI frames (540×960) for the scroll film.
- `media/` — hero, varieties, export, luxury gift box photos, gold emblem logo (transparent PNG), the owner's original vertical film (`scroll-film-original.mp4`, 720×1280, 10 s) and an all-keyframe copy for scrubbing.
- `backend/` — the quote-request backend used on Hark (TypeScript + SQLite schema). It relies on Hark's page runtime; on a normal host replace it (e.g. a small API, Formspree, or a serverless function) keeping the same fields.
- `design-skills/` — design guidance the build followed: frontend-design (anthropics/skills), ui-ux-pro-max and design-system (nextlevelbuilder).
- `docs/HANDOFF.md` — status and next steps.
