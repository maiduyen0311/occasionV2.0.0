# Occasion — intro page

Static landing page for the ThemeForest item (iPhoenix Themes). No build step.

```
page-intro/
├── index.html         # the page
├── assets/intro.css   # styles (brand colors in :root)
├── assets/intro.js    # settings (buy link, GA4, sale), menu, tabs, filter, reveal, buy links
└── images/            # screenshots (JPEG, already resized)
```

- **Preview**: open `index.html` in a browser.
- **Publish**: upload the whole folder to any static host (for example `https://iphoenixthemes.com/themes/occasion/`).
- **Buy links**: every “Buy now” / “Purchase” / “Buy Occasion” / “Add to cart” (demo cards) button has `data-buy` and links to the
  ThemeForest item (https://themeforest.net/item/occasion-sectioned-responsive-shopify-theme-for-supermarket-large-store-groceries-aliexpress/22750511),
  in its `href` and in `BUY_URL` at the top of `assets/intro.js`. Change both if the item URL changes.
- **Sharing & sales**: `og:image` = `images/og-occasion.jpg` (1200 × 630, drawn by `themeforest/sale/og-image.html`,
  `node themeforest/sale/render.js`); all share tags use absolute URLs; canonical set. GA4 / Meta Pixel IDs,
  affiliate link and the Black Friday strip are settings at the top of `assets/intro.js` — see `themeforest/sale/`.
- **Menu**: the item of the section on screen is highlighted (`.is-active`, scroll-spy in `intro.js`).
  No online documentation link: the documentation ships in the download (`documentation/index.html`, FAQ says so).
- **Layout** (2.1 redesign, light editorial): “New in 2.1” top bar → white sticky nav → cream hero (copy + stats on the
  left; collage on the right: auto-scrolling homepage in a browser frame, floating smart search and delivery
  shots, a phone) → orange feature ribbon (marquee) → “New in 2.1” bento (smart search with an On focus / While
  typing switch, cart rewards, delivery estimate, bought together) → demos (tabs on the left, big preview that
  scrolls on hover, info + buttons) → 4 feature stories (Find / Choose / Decide / Buy more) → dark “tools stores
  usually add as apps” grid (2.1 items badged) → inner pages with a filter by design → phones with a design
  switch → upgrade steps + under the hood → FAQ (2 columns) → orange CTA → footer.
- **Interactions** (`intro.js`): `[data-tabs]` with `[data-tab]` buttons and `[data-panel]` panels (demos,
  phones; arrow keys move between tabs); `[data-swap]` buttons change the tile image; `[data-filter]` filters
  `.pages .page` by `data-demo`; each `.browser__screen` gets `--to` (how far its full-page screenshot scrolls).
- **New store design**: in `index.html` add a `.demo-tab` button and a `.demo` panel in `#demos`, a phone panel in `#mobile`,
  a filter button and pages (`data-demo`) in `#pages`, and a full-page screenshot `images/demo-<slug>-full.jpg` (900 px wide).
  Update the numbers (hero stats, FAQ) and `themeforest/` (banners, description) together.
- **Screenshots**: taken from the live demos (occasion-demo.myshopify.com = Occasion, occasion-demo-1.myshopify.com = Home Fashion #1, occasion-demo-2.myshopify.com = Home Fashion #2; visit with ?country=US first so prices are in USD). Files: demo-<slug>-full, page-<slug>-*, m-<slug>-*, f-<slug>-* (slug occasion / fashion1 / fashion2).
  2.1 shots: f-smart-search(-live), f-rewards-cart, f-delivery (2x), f-fbt, f-product-info, f-mini-cart.
  Full page 1440 px → 900 px, inner pages 1440×1100 → 1000×764, phones 390×844 → 520×1125.
- **Style**: only the Occasion palette — Poppins, orange `#fb9455` (buttons, accents), green `#bbd8b2` /
  `#96cc66` (ticks), dark brown `#33302b` (nav, hero, dark sections), cream `#fffcfa` (light sections).
  Tokens live in `:root` of `intro.css`.
- **Occasion wordmark**: inline SVG copied from `snippets/logo-occasion.liquid` (header and footer).
- **Logo**: source files in `design/logo/` (`logo.svg` dark wordmark, `favicon.svg` “p” app icon). Copies here:
  `images/logo-iphoenix.svg` (dark, light backgrounds), `images/logo-iphoenix-white.svg` ,
  `images/logo-mark.svg` (favicon) and `images/logo-mark-white.svg` (CTA watermark). Paths only, no web font.
- Contact used on the page: support@iphoenixthemes.com · https://iphoenixthemes.com

Not part of the buyer package: `scripts/release.js` excludes this folder from the source zip.
