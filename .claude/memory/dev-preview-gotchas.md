---
name: dev-preview-gotchas
description: "How to preview/screenshot the Occasion dev theme reliably (dev theme id, sticky upload errors, cookies, Git Bash paths)"
metadata:
  node_type: memory
  type: project
  originSessionId: 548e1970-0633-45a9-aa66-43391e44fe2e
  modified: 2026-12-15T07:54:01.866Z
---

Development theme on occasion-demo: #148154875955 since 2026-12-15 (the old #146316591155 was deleted from the store; .env SHOPIFY_FLAG_THEME pins it — if `npm run dev` says "No themes … match the ID", run `shopify theme dev` without --theme and put the new id in .env). Live theme is #38129205299 "Occassion_141020" — never push there without approval.

- Screenshots with the test Chrome (CDP, port 9334): start Chrome with `--disable-backgrounding-occluded-windows --disable-renderer-backgrounding` and call `Emulation.setFocusEmulationEnabled`, otherwise the window counts as hidden (document.hidden) and timers / key events do not run. The device metrics override ends with each CDP session, so set it in the same script.

- Shopify rejects schema with blank `default` or option labels > 50 chars, and template values off a range step; run `node scripts/validate-templates.js` before saving. After any upload error the dev proxy shows a sticky "Failed to Upload" page until `npm run dev:stop` + `npm run serve`.
- curl gets the real page while Chrome may get stale/error HTML: clear cookies (CDP Network.clearBrowserCookies) before screenshots.
- Git Bash rewrites args like `/collections/x` to Windows paths — prefix node calls with `MSYS_NO_PATHCONV=1`.
- Store menus are legacy linklists named after link handles; icons are Files named `<handle>.png`.

**Why:** each of these cost several retries on 2026-10-12.
**How to apply:** follow these steps when previewing; related [[occasion-rebuild-plan]].
