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

## Varieties: live 3D bowls (branch `design/varieties-3d-bowls`; round 1 2026-12-24, round 2 2026-12-25)
- `#varieties` photo band replaced by a real-time three.js scene (three@0.160.0, same CDN/import as the hero): three turned-wood bowls (LatheGeometry, procedural canvas grain) on heavy linen with a frayed edge, plank table, warm window key light from the back-left, soft shadows (desktop) + contact shadows (all devices), PMREM room with a bright mullioned window for the reflections.
- **Dates (round 2): a real date model.** Source: "Dried Date Fruit" by Mint, https://mint.gg/free-3d-models/dried-date-fruit — licence **CC0 1.0** (stated on the model page, checked 2026-12-25; covers mesh and textures; no attribution required, commercial use allowed). Mint says it was made with its text/image-to-3D modeler, i.e. not a photogrammetry scan. The file is a 4-date cluster; one fruit was cut out, capped and smoothed, colour detail re-baked to greyscale, a lengthwise wrinkle height map baked (stored in the occlusion slot, used as bumpMap), simplified to ~3.2k triangles, WebP 1024 textures, meshopt → **76 KB GLB** (`media/models/date-single.glb`, credits in `media/models/CREDITS.md`, rebuild scripts in `tools/date-model/`). Because the site is one self-contained file, the GLB is inlined as base64 (~101 KB) in `site/index.html`, read with GLTFLoader + MeshoptDecoder from the same three@0.160.0 jsdelivr (an import map points GLTFLoader's bare `three` import at the very build the page already loads).
- Three looks from one mesh (tint × greyscale detail, gloss, relief, proportion): Soft/Mazafati = near-black, sticky clearcoat, deepest wrinkles; Semi-dry/Piarom = long (narrower non-uniform scale), red-brown, satin; Dry/Zahedi = golden-amber, matte with a little sheen, rounder and shorter, faint relief. One InstancedMesh per bowl plus the single "hero" date that lifts on tap. 16/15/17 dates per bowl on desktop (12/11/13 on phone).
- **No floating dates:** each date is lowered (binary search) until one of ~120 points on its real surface touches the bowl's inner surface or the ellipsoid of a date already placed; candidates are scored by height, so the pile settles low. Seeded, same pile every visit.
- If the GLB/loader cannot be read within 6 s, or with `?bowls=procedural`, the round-1 procedural dates stand in (deformed ellipsoids with crease noise). Tested by blocking the loader: scene still comes up.
- Background (round 2): instead of empty ivory fog, a soft greige wall with a bright 2×2 mullioned window on the left and a linen curtain, as in the photo. It is a backdrop that turns with the camera, so the window always stands behind the bowls at any orbit angle. Dimmed in dark theme.
- Linen heavier (bigger swells, a few draped ridges) and duller; table planks toned down; the ceramic bowls at the back now stand on a folded cloth with their own contact shadows; on phones the lifted date rises less so it stays in frame above the bottom sheet.
- Interaction (unchanged): drag to orbit 360° with damping (camera never goes under the table), pinch / ctrl-wheel zoom only, idle auto-turn that stops on touch. Hover lifts the bowl and shows its group name. Click/tap a bowl: camera flies to it (700 ms), the top date rises and turns, a glass card opens (bottom sheet on phones) with the group name, texture line and varieties copied from the `.x-cat__group` catalogue (FA/EN via data-l). «قیمت این رقم / Quote this variety» presses the catalogue's own `data-variety` button (pick() ticks it, scrolls to `#quote`). Close: ×, Esc, click empty space, or scrolling away. Keyboard: Tab reaches three invisible bowl buttons, Enter opens.
- Fallback: prefers-reduced-motion, no WebGL, three.js not loaded within 9 s, or `?bowls=photo` → the original photo with three gold hotspots opening the same card.
- Added weight: round 1 ≈ 56 KB of HTML/CSS/JS; round 2 ≈ +110 KB (101 KB base64 model + ~9 KB code). No new images in the page.
- Previews: `docs/previews/bowls-3d/` (bowls-desktop.mp4, bowls-phone.mp4, overview/card stills FA+EN, phone stills, fallback stills, `dates-before-after.jpg`). Recorded frame-by-frame in headless Chromium (SwiftShader): look and flow, not real frame rate.
- Not yet checked on a real phone/GPU: frame rate (now ~45 dates × 3.2k tris instanced + shadows on desktop), touch feel, iOS Safari. Pre-existing console warning from the hero canvas (glTexSubImage2D) is unrelated to this scene.

## Still open
- Real brand name, phone/WhatsApp, address, social links.
- Verify variety regions, grades, pack sizes (drafted, not confirmed by owner).
- Not yet tested on a real phone: 3D scene, gyroscope, scroll film smoothness.
- Hosting/domain; replace Hark-specific backend for the quote form.
- Owner wants reports via Bale bot: repo secret BALE_BOT_TOKEN in veloratrade/dastyar is empty (BALE_CHAT_ID is set).

## Owner's rules
- No invented numbers, certificates, years or tonnages.
- Don't change the approved look without asking; ask at most one question per step.
