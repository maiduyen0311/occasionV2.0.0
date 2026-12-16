---
name: intro-docs-redesign-wip
description: "Intro page redesign + documentation reorganisation + ThemeForest 2.1 assets — committed and pushed 2026-12-16 on release/v2.0.0"
metadata:
  type: project
---

On 2026-12-16 the user asked: "tạo lại page intro. viết lại documentation". They chose a completely new intro design with the 2.1 features (Smart search, Cart rewards, Bought together, Delivery estimate) as the highlight. The docs are reorganised along the buyer journey and keep the current docs look. Committed and pushed on release/v2.0.0 the same day.

- page-intro/: new light editorial layout, with fresh screenshots from the 3 live demos.
- documentation/features.html: "Step 3 · Sales features", one section per sales feature. pages.html is now "Step 4 · Pages".
- themeforest/: the listing content was rewritten for 2.1. The thumbnail (one pixel-aligned SVG) and the inline preview (590x300) were redesigned. New banner 11-new-in-2-1 and screenshots 21–25 were added.
- The paste block for "Comments for the reviewer" is the "Update 2.1.0" section of themeforest/content/05-message-to-reviewer.md.

Still to do by the user: upload 11-new-in-2-1.jpg and the new 07-built-in.jpg to iphoenixthemes.com/themes/occasion/themeforest/, then upload the update on ThemeForest.

**Why:** keeps the 2.1 listing state. **How to apply:** when changing the listing or the intro, rebuild with `node themeforest/preview/build.js` and `npm run release`. Related [[themeforest-release]], [[iphoenix-url-convention]].
