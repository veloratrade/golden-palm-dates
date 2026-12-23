# Handoff — 2026-12-23

## Done (in site/index.html)
- Palette: ivory/sand base, date-brown text, palm green brand colour (#1f4a36 / #143024), gold only as accent (#b8913f). Owner does NOT want Velora's black-and-gold; he wants Velora's 3D feel.
- Hero: three.js gold medallion (palm + crescent emblem) with 9 orbiting glossy dates and gold dust; pointer / gyroscope tilt; CSS 3D fallback; pixel ratio ≤1.5; paused off-screen.
- `#scroll-film`: 300vh sticky canvas scrubbing 80 frames of the owner's video (grove → palm → bunch → falling date → gift box), 4 FA/EN captions at 0/25/50/75 %, full-screen on phones, 9:16 centred on desktop, reduced-motion = last frame.
- Sections: three ways to buy (retail / wholesale-export / import), Gift Collection (luxury-box), varieties (Mazafati, Piarom, Rabbi, Zahedi, Kabkab, Shahani + imported Medjool, Sukkari, Ajwa, Barhi) with per-variety quote buttons, grades A+/A/B table, 6-step export process, packaging & private label, why us (no invented stats), quote form, footer «اطلاعات تماس به‌زودی».
- FA/EN switch, RTL, Vazirmatn, Persian digits.

## Stopped mid-way (not applied): luxury header
Owner said the header is too plain. Requested:
- Thin palm-green announcement strip rotating «صادرات، عمده و خرده | نمونه‌ی رایگان برای خریداران عمده» and «مجموعه‌ی هدیه‌ی نوروز ۱۴۰۵».
- Centred lockup: gold emblem + «نخلستان طلایی» (heavy Vazirmatn) + "GOLDEN PALM · EST. IRAN", nav split on both sides, FA/EN + gold-outlined «درخواست قیمت» at edges; frosted glass, gold hairline, shrinks on scroll; gold centre-out underline on nav.
- Mobile: full-screen ivory menu with staggered reveal.
- Hero: thin inset gold frame, «برداشت تازه ۱۴۰۵» seal, bigger metallic headline, scroll cue into the film.

## Still open
- Real brand name, phone/WhatsApp, address, social links.
- Verify variety regions, grades, pack sizes (drafted, not confirmed by owner).
- Not yet tested on a real phone: 3D scene, gyroscope, scroll film smoothness.
- Hosting/domain; replace Hark-specific backend for the quote form.
- Owner wants reports via Bale bot: repo secret BALE_BOT_TOKEN in veloratrade/dastyar is empty (BALE_CHAT_ID is set).

## Owner's rules
- No invented numbers, certificates, years or tonnages.
- Don't change the approved look without asking; ask at most one question per step.
