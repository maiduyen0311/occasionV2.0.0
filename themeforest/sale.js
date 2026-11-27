/**
 * The current ThemeForest sale, in one place. Change it here, then rebuild:
 *   node themeforest/preview/build.js --sale     sale inline preview + preview zip + description banner + description
 *
 * Read by preview/inline-preview-sale.html, preview/banners.html?b=sale and preview/build.js.
 * Plan + copy: sale/05-black-friday.md. When the sale ends, upload the regular preview again
 * (dist/themeforest-upload/3-theme-preview/, from npm run release) and set the price back.
 */
(function (root) {
  var SALE = {
    name: 'Black Friday',     // shown on the badges
    slug: 'black-friday',     // output folder / file names
    price: '$33',             // sale price buyers see on ThemeForest
    regular: '$48',           // regular price (struck through)
    off: '30%',               // ($48 − $33) / $48 = 31 %; never print more than the real discount
    start: '2026-11-27',
    end: '2026-12-07',        // last day of the sale
    ends: 'December 7',       // the same date, as printed
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SALE;
  else root.OC_SALE = SALE;
})(this);
