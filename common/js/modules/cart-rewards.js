// Cart rewards — tiered progress bar with an automatic free gift.
//
// Markup: snippets/cart-rewards.liquid → empty [data-cart-rewards] placeholders (mini cart,
// cart page, product page). Store rules: Theme settings → "Cart rewards", printed once as JSON by
// layout/theme.liquid (#TmRewardsConfig): up to 3 tiers { amount (shop currency, cents), type
// (shipping | discount | gift), label, variant (gift variant id) }.
//
// • The bar is drawn here from /cart.js so it follows the presentment currency
//   (Shopify.currency.rate) and never shows stale amounts on cached pages.
// • Progress counts the cart subtotal without the reward lines themselves.
// • Gift tiers: when the subtotal reaches the tier, the gift variant is added once with the hidden
//   line property `_reward` (= tier number); below the tier it is removed again; a quantity above 1
//   is set back to 1. The price is not changed by the theme: the merchant makes the gift free with an
//   automatic discount (or a $0 product) — see documentation/customize.html#rewards.
// • After a gift change the mini cart and the cart page sections are re-rendered in place (the mini
//   cart does not pop open).
//
// Refresh triggers: Dawn pub/sub cartUpdate, 'cart:update', 'tm:cart-updated', 'tm:cart:update',
// and new placeholders appearing (the mini cart and cart page re-render their HTML on each change).

import { formatMoney } from './money.js';

let config = null;
let cart = null;
let busy = false;
let queued = false;
let timer = 0;
const failed = new Set(); // gift variants that could not be added (sold out…): don't retry in a loop

const ICONS = {
  shipping: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 5.5h12v10h-12zM13.5 9h4.2l3.3 3.6v2.9h-7.5"/><circle cx="5.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
  discount: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/></svg>',
  gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v9H5v-9M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>',
  done: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
};

function readConfig() {
  const el = document.getElementById('TmRewardsConfig');
  if (!el) return null;
  try {
    const c = JSON.parse(el.textContent);
    c.tiers = (c.tiers || []).filter((t) => t.amount > 0 && (t.type !== 'gift' || t.variant)).sort((a, b) => a.amount - b.amount);
    return c.tiers.length ? c : null;
  } catch (e) {
    return null;
  }
}

const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rate = () => Number(window.Shopify?.currency?.rate) || 1;
const moneyFmt = () => config.moneyFormat || '${{amount}}';
const isReward = (item) => item.properties && item.properties._reward != null && item.properties._reward !== '';

// Subtotal the tiers are compared with: every line except the rewards themselves
function progressTotal(c) {
  return c.items.reduce((sum, item) => (isReward(item) ? sum : sum + item.final_line_price), 0);
}

function tiersWithAmounts() {
  const r = rate();
  return config.tiers.map((t, i) => ({ ...t, index: i + 1, cents: Math.round(t.amount * r) }));
}

// --- drawing -----------------------------------------------------------------------------
function message(total, tiers) {
  const next = tiers.find((t) => total < t.cents);
  if (!next) return escapeHtml(config.strings.done);
  const amount = `<strong>${escapeHtml(formatMoney(next.cents - total, moneyFmt()))}</strong>`;
  const reward = `<strong>${escapeHtml(next.label)}</strong>`;
  return escapeHtml(config.strings.progress).replace('[amount]', amount).replace('[reward]', reward);
}

function draw(el) {
  if (!config || !cart) return;
  const layout = el.dataset.layout || 'cart';
  if (cart.item_count === 0 && layout !== 'product') {
    el.hidden = true;
    return;
  }
  const tiers = tiersWithAmounts();
  const total = progressTotal(cart);
  const max = tiers[tiers.length - 1].cents;
  const pct = Math.min(100, Math.round((total / max) * 100));
  const reachedAll = total >= max;

  const steps = tiers.map((t) => {
    const reached = total >= t.cents;
    const left = Math.min(100, (t.cents / max) * 100);
    return `<li class="tm-rewards__step${reached ? ' is-reached' : ''}" style="--pos:${left.toFixed(2)}%">
      <span class="tm-rewards__dot">${reached ? ICONS.done : ICONS[t.type] || ICONS.gift}</span>
      <span class="tm-rewards__label">${escapeHtml(t.label)}</span>
      <span class="tm-rewards__amount">${escapeHtml(formatMoney(t.cents, moneyFmt()))}</span>
    </li>`;
  }).join('');

  el.innerHTML = `
    <p class="tm-rewards__msg" aria-live="polite">${message(total, tiers)}</p>
    <div class="tm-rewards__bar">
      <div class="tm-rewards__track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${escapeHtml(config.strings.aria)}">
        <span class="tm-rewards__fill" style="width:${pct}%"></span>
      </div>
      <ol class="tm-rewards__steps list-unstyled" role="list">${steps}</ol>
    </div>`;
  el.classList.toggle('is-complete', reachedAll);
  el.hidden = false;
  el.dataset.rewardsDrawn = '1';
}

const drawAll = () => document.querySelectorAll('[data-cart-rewards]').forEach(draw);

// --- gift sync ---------------------------------------------------------------------------
function pendingChanges(c) {
  const total = progressTotal(c);
  const updates = {};
  const adds = [];
  tiersWithAmounts().filter((t) => t.type === 'gift').forEach((t) => {
    const lines = c.items.filter((item) => isReward(item) && String(item.properties._reward) === String(t.index));
    const reached = total >= t.cents;
    if (reached) {
      if (!lines.length && !failed.has(t.variant)) adds.push({ id: t.variant, quantity: 1, properties: { _reward: String(t.index) } });
      lines.forEach((item, i) => {
        if (i > 0) updates[item.key] = 0; // one gift per tier
        else if (item.quantity !== 1 || String(item.variant_id) !== String(t.variant)) updates[item.key] = String(item.variant_id) === String(t.variant) ? 1 : 0;
      });
      if (lines.length && String(lines[0].variant_id) !== String(t.variant) && !failed.has(t.variant)) {
        adds.push({ id: t.variant, quantity: 1, properties: { _reward: String(t.index) } }); // gift product changed in settings
      }
    } else {
      lines.forEach((item) => { updates[item.key] = 0; });
    }
  });
  // reward lines of tiers that no longer exist
  c.items.filter(isReward).forEach((item) => {
    if (!config.tiers[Number(item.properties._reward) - 1] || config.tiers[Number(item.properties._reward) - 1].type !== 'gift') updates[item.key] = 0;
  });
  return { updates, adds };
}

function sectionsToRender() {
  const list = [];
  const drawer = document.querySelector('cart-drawer');
  if (drawer) list.push({ section: 'cart-drawer', render: (html) => renderDrawer(drawer, html) });
  if (document.getElementById('cart-icon-bubble')) {
    list.push({ section: 'cart-icon-bubble', render: (html) => replaceInner(document.getElementById('cart-icon-bubble'), html, '.shopify-section') });
  }
  const page = document.querySelector('cart-items:not(cart-drawer-items)');
  if (page && typeof page.getSectionsToRender === 'function') {
    page.getSectionsToRender().forEach((s) => {
      if (s.section === 'cart-icon-bubble') return;
      const host = document.getElementById(s.id);
      if (!host) return;
      list.push({ section: s.section, render: (html) => replaceInner(host.querySelector(s.selector) || host, html, s.selector) });
    });
  }
  return list;
}

function replaceInner(target, html, selector) {
  if (!target || !html) return;
  const source = new DOMParser().parseFromString(html, 'text/html').querySelector(selector || '.shopify-section');
  if (source) target.innerHTML = source.innerHTML;
}

// Same as Dawn's CartDrawer.renderContents, without opening the drawer
function renderDrawer(drawer, html) {
  const inner = document.querySelector('#CartDrawer');
  replaceInner(inner, html, '#CartDrawer');
  drawer.classList.toggle('is-empty', cart?.item_count === 0);
  drawer.querySelector('#CartDrawer-Overlay')?.addEventListener('click', () => drawer.close?.());
}

async function post(url, body) {
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await resp.json();
  if (!resp.ok || json.status) throw new Error(json.description || json.message || 'cart error');
  return json;
}

async function sync(c) {
  const { updates, adds } = pendingChanges(c);
  if (!Object.keys(updates).length && !adds.length) return false;
  const targets = sectionsToRender();
  const sections = targets.map((t) => t.section);
  let json = null;
  const routes = window.routes || {};
  if (Object.keys(updates).length) {
    json = await post(`${routes.cart_update_url || '/cart/update'}.js`, { updates, sections, sections_url: window.location.pathname });
  }
  for (const item of adds) {
    try {
      // eslint-disable-next-line no-await-in-loop
      json = await post(`${routes.cart_add_url || '/cart/add'}.js`, { items: [item], sections, sections_url: window.location.pathname });
    } catch (e) {
      failed.add(item.id);
    }
  }
  if (json && json.sections) targets.forEach((t) => t.render(json.sections[t.section]));
  return true;
}

// --- refresh loop ------------------------------------------------------------------------
async function refresh() {
  if (!config) return;
  if (busy) { queued = true; return; }
  busy = true;
  try {
    for (let pass = 0; pass < 3; pass += 1) {
      // eslint-disable-next-line no-await-in-loop
      cart = await (await fetch(`${window.routes?.cart_url || '/cart'}.js`, { credentials: 'same-origin' })).json();
      drawAll();
      // eslint-disable-next-line no-await-in-loop
      if (!(await sync(cart))) break;
    }
  } catch (e) {
    /* offline: keep the last bar */
  } finally {
    busy = false;
    if (queued) { queued = false; schedule(); }
  }
}

function schedule(delay = 120) {
  clearTimeout(timer);
  timer = setTimeout(refresh, delay);
}

export default {
  init() {
    if (!config) config = readConfig();
    if (!config) return;
    if (document.documentElement.dataset.rewardsBound === '1') {
      drawAll();
      return;
    }
    document.documentElement.dataset.rewardsBound = '1';

    ['cart:update', 'tm:cart-updated', 'tm:cart:update'].forEach((name) => document.addEventListener(name, () => schedule()));
    // Dawn pub/sub (assets/pubsub.js, constants.js: PUB_SUB_EVENTS is a global const, not on window)
    if (typeof window.subscribe === 'function') window.subscribe('cart-update', () => schedule());
    // Placeholders re-rendered by the mini cart / cart page: draw from the last cart at once,
    // then re-read the cart (the change that re-rendered them may have crossed a tier)
    if ('MutationObserver' in window) {
      new MutationObserver(() => {
        const fresh = [...document.querySelectorAll('[data-cart-rewards]')].filter((el) => !el.dataset.rewardsDrawn);
        if (!fresh.length) return;
        fresh.forEach(draw);
        schedule(250);
      }).observe(document.body, { childList: true, subtree: true });
    }
    schedule(0);
  },
  refresh: () => schedule(0),
};
