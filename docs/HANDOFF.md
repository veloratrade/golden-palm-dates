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

## Varieties: live 3D bowls (branch `design/varieties-3d-bowls`, 2026-12-24)
- `#varieties` photo band replaced by a real-time three.js scene (three@0.160.0, same CDN/import as the hero): three turned-wood bowls (LatheGeometry, procedural canvas grain) on wrinkled linen with a frayed edge, plank table fading into the page ivory, warm window key light from the back-left, soft shadows (desktop) + contact shadows (all devices), PMREM room with a bright mullioned window for the reflections.
- Dates are procedural (no textures/models): deformed ellipsoids with crease noise, crevice colour, fine bump and MeshPhysicalMaterial. Soft/Mazafati = near-black, sticky clearcoat, loose folds; Semi-dry/Piarom = long, red-brown, fine lengthwise wrinkles, satin; Dry/Zahedi = rounder golden-amber, matte, smoother. 11/10/12 dates per bowl on desktop (8/7/9 on phone), settled into the bowl by a seeded drop so the pile is the same every visit.
- Interaction: drag to orbit 360° with damping (camera never goes under the table), pinch / ctrl-wheel zoom only (plain wheel still scrolls the page), idle auto-turn that stops on touch and resumes after 12 s idle. Hover lifts the bowl and shows its group name. Click/tap a bowl: camera flies to it (700 ms), the top date rises and turns slowly, a glass card opens (bottom sheet on phones) with the group name, its texture line and its varieties, all copied from the `.x-cat__group` catalogue (FA/EN via data-l). «قیمت این رقم / Quote this variety» presses the catalogue's own `data-variety` button, so the existing pick() ticks the variety and the link scrolls to `#quote`. Close: ×, Esc, click empty space, or scrolling the scene away. Keyboard: Tab reaches three invisible bowl buttons (aria-labels FA/EN), Enter opens, focus goes to the card title and returns on Esc.
- Wide screens show the bowls in a row like the photo; tall screens (phones) a close triangle. Phone: no shadow maps, fewer/lighter dates, pixel ratio ≤1.25, `touch-action: pan-y` so vertical swipes still scroll the page.
- Fallback: prefers-reduced-motion, no WebGL, three.js not loaded within 9 s, or `?bowls=photo` → the original photo stays with three gold hotspots that open the same card (below the photo on phones). The 3D starts loading only when the section is ~700 px from view and pauses off-screen.
- Added weight ≈ 56 KB of HTML/CSS/JS, no new images.
- Previews: `docs/previews/bowls-3d/` (bowls-desktop.mp4, bowls-phone.mp4, overview/card stills FA+EN, phone stills, fallback stills). Recorded frame-by-frame in headless Chromium (SwiftShader), so they show the look and flow, not real frame rate.
- Not yet checked on a real phone/GPU: frame rate, touch feel, iOS Safari. Pre-existing console warning from the hero canvas (glTexSubImage2D) is unrelated to this scene.

## Still open
- Real brand name, phone/WhatsApp, address, social links.
- Verify variety regions, grades, pack sizes (drafted, not confirmed by owner).
- Not yet tested on a real phone: 3D scene, gyroscope, scroll film smoothness.
- Hosting/domain; replace Hark-specific backend for the quote form.
- Owner wants reports via Bale bot: repo secret BALE_BOT_TOKEN in veloratrade/dastyar is empty (BALE_CHAT_ID is set).

## Owner's rules
- No invented numbers, certificates, years or tonnages.
- Don't change the approved look without asking; ask at most one question per step.
