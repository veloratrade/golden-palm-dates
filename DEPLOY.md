# Deploying the Golden Palm Dates site

The whole website is the `site/` folder. It is plain static files (HTML, CSS, JS, WebP images,
one font, three.js), all with relative paths, so it runs from any static host, from a sub-path
(e.g. `user.github.io/golden-palm-dates/`) or straight from a folder. There is no build step.

```
site/
  index.html            the page (Persian RTL first, English switch)
  css/site.css          all styles
  js/config.js          <- the ONE file to edit before going live (form + contact)
  js/app.js             language, header, menu, quote form
  js/film.js            scroll film (phones: media/frames/f01..f80.webp 9:16; landscape >= 760 px: media/frames-wide/w01..w80.webp 16:9; progressive)
  js/hero3d.js          3D orbiting dates (loads vendor/three.module.min.js after the page)
  media/                photos (WebP, responsive sizes) and the 80 film frames
  fonts/                Vazirmatn variable font (SIL OFL, licence included)
  vendor/               three.js r160 (MIT, licence included)
  _headers              cache headers for Cloudflare Pages (ignored elsewhere)
  .nojekyll             tells GitHub Pages to serve files as they are
```

Nothing is loaded from Google Fonts or a CDN, so the page also works where those are slow or blocked.

## 1. Before going live: `site/js/config.js`

- **Quote form.** Pick one:
  - Formspree: create a form, then set `endpoint: "https://formspree.io/f/XXXXXXXX"`.
  - Web3Forms: set `endpoint: "https://api.web3forms.com/submit"` and
    `extraFields: { access_key: "YOUR-KEY", subject: "Quote request" }`.
  - Your own endpoint: any URL that accepts a JSON `POST`.
  - No service yet: set `mailto: "you@example.com"`; the button opens the visitor's mail app
    with every field filled in.
  - If both are empty the form validates but says sending is not set up yet.
- The request carries the same fields as the old Hark backend:
  `id, name, company, country, phone, email, buyer_type, varieties[], grade, quantity, unit,
  packaging, destination, message, lang`. The hidden `website` field is a bot trap; requests
  with it filled are dropped in the browser.
- **Contact.** Fill `contact` (phone, WhatsApp, email, address in FA/EN). The footer shows each
  line once it is filled; until then it keeps "Contact details coming soon".

## 2a. Cloudflare Pages

1. Cloudflare dashboard > Workers & Pages > Create > Pages > Connect to Git > `veloratrade/golden-palm-dates`.
2. Production branch: `main`. Framework preset: **None**. Build command: *(leave empty)*.
   Build output directory: **`site`**.
3. Save and deploy. Add the custom domain under the project's Custom domains tab.

`site/_headers` gives photos, frames, the font and three.js long cache lifetimes.

## 2b. GitHub Pages

GitHub Pages can only publish a branch's root or `/docs` folder directly, so `site/` is published
with a small workflow:

1. Settings > Pages > Build and deployment > Source: **GitHub Actions**.
2. Copy `deploy/github-pages.yml` to `.github/workflows/pages.yml` and merge it into `main`.
3. Every push to `main` that touches `site/` republishes. The address appears under Settings > Pages.

(The workflow is kept outside `.github/` on purpose so nothing publishes until someone decides to.)

## 3. After the domain is known

- Change `og:image` in `site/index.html` to the full address
  (`https://your-domain/media/luxury-box-1200.webp`) so link previews show the gift box.
- Optional: add `<link rel="canonical" href="https://your-domain/">`.

## Preview locally

```
cd site && python3 -m http.server 8080
# open http://localhost:8080
```

## Content still to confirm (left as is, marked in the HTML with `data-confirm` / comments)

- Real brand name (currently the working name «نخلستان طلایی / Golden Palm»; search and replace in `site/index.html`).
- Phone / WhatsApp, address (in `js/config.js`).
- Package sizes (500 g, 1 kg, 5 kg, 10 kg cartons) in the Packaging list and the form.
- Variety regions, grades and the "by the kg / ton / container" figures.
