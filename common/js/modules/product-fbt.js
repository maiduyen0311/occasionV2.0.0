// "Frequently bought together" (sections/product-fbt.liquid, snippets/fbt-item.liquid).
//
// • Automatic products: fetches the section through Shopify's product recommendations
//   endpoint (complementary → related, per the section setting), keeps up to `data-max`
//   products, falls back to the section's fallback products, else the section stays hidden.
// • Each item: checkbox + variant select; the product of the page follows the variant chosen
//   in the product form (main-product dispatches `change` on its input[name="id"]).
// • Running total (+ compare-at total, optional discount preview) and one button that adds
//   every ticked item through the shared mini-cart addToCart.
import { addToCart } from './mini-cart.js';
import { formatMoney } from './money.js';

const INTENTS = {
  complementary: ['complementary', 'related'],
  complementary_only: ['complementary'],
  related: ['related'],
};

async function fetchItems(root) {
  const currentId = root.dataset.productId;
  const keep = (li) => li.dataset.productId !== currentId;
  for (const intent of INTENTS[root.dataset.intent] || ['related']) {
    try {
      const resp = await fetch(`${root.dataset.url}&intent=${intent}`);
      if (!resp.ok) continue;
      const doc = new DOMParser().parseFromString(await resp.text(), 'text/html');
      const tpl = doc.querySelector('template[data-fbt-recs]');
      const items = tpl ? [...tpl.content.querySelectorAll('[data-fbt-item]')].filter(keep) : [];
      if (items.length) return items;
    } catch (e) { /* offline / blocked: try the next source */ }
  }
  const fallback = root.querySelector('template[data-fbt-fallback]');
  return fallback ? [...fallback.content.querySelectorAll('[data-fbt-item]')].filter(keep) : [];
}

function initFbt(root) {
  if (root.dataset.bound === '1') return;
  root.dataset.bound = '1';

  const fmt = root.dataset.moneyFormat;
  const discount = Number(root.dataset.discount) || 0;
  const minItems = Number(root.dataset.minItems) || 2;
  const list = root.querySelector('[data-fbt-list]');
  const totalEl = root.querySelector('[data-fbt-total]');
  const compareEl = root.querySelector('[data-fbt-total-compare]');
  const countEl = root.querySelector('[data-fbt-count]');
  const saveEl = root.querySelector('[data-fbt-save]');
  const addBtn = root.querySelector('[data-fbt-add]');
  let state = [];

  const setVariant = (s, id) => {
    const v = s.variants.find((x) => String(x.id) === String(id)) || s.variants.find((x) => x.available) || s.variants[0];
    s.variant = v || null;
    if (!v) return;
    const { item } = s;
    item.querySelector('[data-fbt-id]').value = v.id;
    if (s.select && s.select.value !== String(v.id)) s.select.value = String(v.id);
    item.querySelector('[data-fbt-price]').textContent = formatMoney(v.price, fmt);
    const cmp = item.querySelector('[data-fbt-compare]');
    const onSale = v.compare_at_price > v.price;
    cmp.hidden = !onSale;
    if (onSale) cmp.textContent = formatMoney(v.compare_at_price, fmt);
    const img = item.querySelector('[data-fbt-image]');
    if (img && v.image) { img.srcset = ''; img.src = v.image; }
    const check = item.querySelector('[data-fbt-check]');
    check.disabled = !v.available;
    if (!v.available) check.checked = false;
    item.classList.toggle('is-unavailable', !v.available);
  };

  const update = () => {
    const picked = state.filter((s) => s.check.checked && s.variant && s.variant.available);
    const total = picked.reduce((sum, s) => sum + s.variant.price, 0);
    const compareTotal = picked.reduce((sum, s) => sum + Math.max(s.variant.price, s.variant.compare_at_price || 0), 0);
    const applies = discount > 0 && picked.length >= minItems;
    const pay = applies ? Math.round((total * (100 - discount)) / 100) : total;
    const was = applies ? compareTotal : compareTotal > total ? compareTotal : 0;

    totalEl.textContent = formatMoney(pay, fmt);
    compareEl.hidden = !(was > pay);
    if (was > pay) compareEl.textContent = formatMoney(was, fmt);
    saveEl.hidden = !(was > pay);
    if (was > pay) saveEl.textContent = (root.dataset.save || '').replace('[amount]', formatMoney(was - pay, fmt));
    countEl.textContent = (picked.length === 1 ? root.dataset.selectedOne : root.dataset.selectedOther || '').replace('[count]', picked.length);
    addBtn.disabled = picked.length === 0;
    state.forEach((s) => s.item.classList.toggle('is-checked', s.check.checked));
  };

  const bindItems = () => {
    state = [...list.querySelectorAll('[data-fbt-item]')].map((item) => {
      let variants = [];
      try { variants = JSON.parse(item.querySelector('[data-fbt-variants]').textContent); } catch (e) { /* none */ }
      const s = { item, variants, variant: null, select: item.querySelector('[data-fbt-variant]'), check: item.querySelector('[data-fbt-check]') };
      setVariant(s, item.querySelector('[data-fbt-id]').value);
      if (s.select) s.select.addEventListener('change', () => { setVariant(s, s.select.value); update(); });
      s.check.addEventListener('change', update);
      return s;
    });
    update();
  };

  // The product of the page follows the product form's variant
  document.addEventListener('change', (e) => {
    if (!e.target.matches?.('.main-product__form input[name="id"]')) return;
    const current = state.find((s) => s.item.hasAttribute('data-fbt-current'));
    if (current) { setVariant(current, e.target.value); update(); }
  });

  addBtn.addEventListener('click', async () => {
    const lines = state
      .filter((s) => s.check.checked && s.variant && s.variant.available)
      .map((s) => ({ id: s.variant.id, quantity: 1 }));
    if (!lines.length) return;
    addBtn.classList.add('is-loading');
    addBtn.disabled = true;
    try { await addToCart(lines); } catch (err) { window.TmCart?.toast?.(err.message); }
    addBtn.classList.remove('is-loading');
    update();
  });

  if (root.dataset.url) {
    fetchItems(root).then((items) => {
      const max = Number(root.dataset.max) || 2;
      items.slice(0, max).forEach((li) => list.appendChild(document.importNode(li, true)));
      if (list.querySelectorAll('[data-fbt-item]').length < 2) return; // nothing to pair with
      bindItems();
      root.hidden = false;
    });
  } else if (list.querySelectorAll('[data-fbt-item]').length < 2) {
    root.hidden = true;
  } else {
    bindItems();
  }
}

export default {
  init() {
    document.querySelectorAll('[data-fbt]').forEach(initFbt);
  },
};
