# Handoff — 2026-12-23 (updated)

## Done
- Palette: ivory/sand base, date-brown text, palm green brand colour (#1f4a36 / #143024), gold only as accent (#b8913f). No black-and-gold.
- Luxury header: palm-green announcement strip rotating «صادرات، عمده و خرده | نمونه‌ی رایگان برای خریداران عمده» and «مجموعه‌ی هدیه‌ی نوروز ۱۴۰۵»;
  centred gold emblem + «نخلستان طلایی» + "GOLDEN PALM · EST. IRAN"; nav split on both sides (≥1280 px); FA/EN and gold-outlined «درخواست قیمت» at the edges;
  frosted glass with gold hairline, shrinks on scroll; gold centre-out underline (also marks the current section);
  below 1280 px a burger opens a full-screen ivory menu with staggered reveal (Esc, focus trap, scroll lock).
- Hero: thin inset gold frame, «برداشت تازه ۱۴۰۵» seal, bigger metallic palm-green headline, scroll cue into the film;
  the hero film with the stamp, headline and actions over it; the three.js medallion and orbiting dates were removed in Dec 2026 at the owner's request (no WebGL, no three.js download).
- Scroll film: 80 WebP frames per device, loaded near the film, coarse to fine: 9:16 set `site/media/frames/` (phones) and a 16:9 set `site/media/frames-wide/` (landscape >= 760 px, 720x405 crops of the same source that follow the subject).
- Sections unchanged in content: gift collection, three ways to buy, varieties, grades, export steps, packaging, why us, quote form.
- Static hosting: `site/` with relative paths, self-hosted font, form via `site/js/config.js` (JSON endpoint or mailto). See `DEPLOY.md`.

## Still open (waiting on the owner)
- Real brand name, phone/WhatsApp, address, social links.
- Confirm variety regions, grades, the kg/ton/container figures and pack sizes (drafted, not confirmed).
- Choose the form service (Formspree / Web3Forms / own endpoint) or an inbox for the mailto fallback.
- Hosting/domain choice; then set the absolute og:image URL.
- Real-phone check on an actual iPhone (Safari) and Android: tested here only in emulation (see PR).
- Owner wants reports via Bale bot: repo secret BALE_BOT_TOKEN in veloratrade/dastyar is empty (BALE_CHAT_ID is set).

## Owner's rules
- No invented numbers, certificates, years or tonnages.
- Don't change the approved look without asking; ask at most one question per step.

## Hero film and scroll motion (v2)
- site/media/hero-720.{webm,mp4} (9:16, portrait phones/tablets) and hero-wide.{webm,mp4} (16:9, landscape >= 760 px),
  boomerang loops, no audio; posters hero-poster-*.webp / hero-wide-poster*.webp (first frame).
- The film plays for every visitor (no reduced-motion / data-saver / slow-connection gating, owner's decision Dec 2026).
  The <video> is in index.html (muted autoplay loop playsinline preload=auto); an inline script gives it its src at
  once, only the matching file: MP4 (H.264 Main@3.1, yuv420p, faststart) first, WebM (VP9) only where H.264 is not
  supported. The poster stays until 'playing', then the film fades in; js/herovideo.js retries play() on canplay and
  on the first touch/scroll. To replace a film keep the file names, or change data-portrait / data-landscape on
  #x-herofilm in index.html (one attribute each).
- English on wide screens shows the 16:9 film mirrored (last CSS block in css/site.css) so the dates stay opposite the text.
- js/motion.js: scroll reveals, photo parallax, export-steps line; off with prefers-reduced-motion.
