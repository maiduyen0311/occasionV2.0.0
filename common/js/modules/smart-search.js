/**
 * Smart search — Theme settings → Smart search (JSON #TmSearchConfig in layout/theme.liquid).
 *
 * Works on top of Dawn's <predictive-search> (assets/predictive-search.js), never replacing it:
 * - focusing an empty search box opens a suggestions panel ([data-search-panel]) with recent
 *   searches (localStorage), popular searches and trending products (sections/search-trending,
 *   fetched once, the first time a panel opens);
 * - live results: the typed words are highlighted, and when a category is picked in the header
 *   (header-middle-search) only the products of that collection are kept;
 * - nothing found (predictive dropdown and /search): popular searches + trending products;
 * - the header placeholder types the popular searches one after the other;
 * - "/" jumps to the search box.
 */

const STORE_KEY = 'tm_recent_searches';
const RECENT_MAX = 6;

let config = null;
let trendingPromise = null;

function readConfig() {
  const el = document.getElementById('TmSearchConfig');
  if (!el) return null;
  try {
    const c = JSON.parse(el.textContent);
    c.popular = (c.popular || []).map((t) => String(t).trim()).filter(Boolean);
    c.strings = c.strings || {};
    return c;
  } catch (e) {
    return null;
  }
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const searchUrl = (q) => `${config.searchUrl}?q=${encodeURIComponent(q)}&type=product&options%5Bprefix%5D=last`;

// --- Recent searches -------------------------------------------------------------------------
const recent = {
  get() {
    try {
      const list = JSON.parse(localStorage.getItem(STORE_KEY));
      return Array.isArray(list) ? list.filter((q) => typeof q === 'string') : [];
    } catch (e) {
      return [];
    }
  },
  save(list) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(list));
    } catch (e) {
      /* private mode */
    }
  },
  add(q) {
    const term = String(q || '').trim();
    if (!config.recent || !term || term.length > 80) return;
    const lower = term.toLowerCase();
    this.save([term, ...this.get().filter((x) => x.toLowerCase() !== lower)].slice(0, RECENT_MAX));
  },
  remove(q) {
    const lower = String(q).toLowerCase();
    this.save(this.get().filter((x) => x.toLowerCase() !== lower));
  },
  clear() {
    this.save([]);
  },
};

// --- Icons -----------------------------------------------------------------------------------
const ICON = {
  clock:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  trend:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
  close:
    '<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};

// --- Panel rendering -------------------------------------------------------------------------
function recentGroup() {
  const list = config.recent ? recent.get() : [];
  if (!list.length) return '';
  const chips = list
    .map(
      (q) => `<li class="tm-search-chip tm-search-chip--recent">
        <a href="${esc(searchUrl(q))}">${ICON.clock}<span>${esc(q)}</span></a>
        <button type="button" class="tm-search-chip__remove" data-search-recent-remove="${esc(q)}" aria-label="${esc(`${config.strings.remove || 'Remove'}: ${q}`)}">${ICON.close}</button>
      </li>`
    )
    .join('');
  return `<div class="tm-search-panel__group" data-search-recent>
    <div class="tm-search-panel__head">
      <p class="tm-search-panel__title">${esc(config.strings.recent || '')}</p>
      <button type="button" class="tm-search-panel__clear" data-search-recent-clear>${esc(config.strings.clear || '')}</button>
    </div>
    <ul class="tm-search-chips list-unstyled" role="list">${chips}</ul>
  </div>`;
}

function popularGroup() {
  if (!config.popular.length) return '';
  const chips = config.popular
    .map((q) => `<li class="tm-search-chip"><a href="${esc(searchUrl(q))}">${ICON.trend}<span>${esc(q)}</span></a></li>`)
    .join('');
  return `<div class="tm-search-panel__group">
    <p class="tm-search-panel__title">${esc(config.strings.popular || '')}</p>
    <ul class="tm-search-chips list-unstyled" role="list">${chips}</ul>
  </div>`;
}

function trendingGroup() {
  if (!config.trendingUrl) return '';
  return `<div class="tm-search-panel__group tm-search-panel__group--products" data-search-trending hidden>
    <p class="tm-search-panel__title">${esc(config.strings.trending || '')}</p>
    <div data-search-trending-list></div>
  </div>`;
}

function loadTrending(panel) {
  const group = panel.querySelector('[data-search-trending]');
  if (!group) return;
  if (!trendingPromise) {
    trendingPromise = fetch(config.trendingUrl)
      .then((r) => (r.ok ? r.text() : ''))
      .then((html) => {
        const list = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-search-trending-items]');
        return list && list.children.length ? list.outerHTML : '';
      })
      .catch(() => '');
  }
  trendingPromise.then((html) => {
    if (!html || !group.isConnected) return;
    group.querySelector('[data-search-trending-list]').innerHTML = html;
    group.hidden = false;
  });
}

/** Fills a panel. withRecent: the focus panel; the "nothing found" panels skip it. */
function renderPanel(panel, withRecent) {
  const notice = panel.querySelector('.tm-search-panel__notice');
  const hint = !withRecent && config.strings.emptyHint
    ? `<p class="tm-search-panel__hint">${esc(config.strings.emptyHint)}</p>`
    : '';
  const body = (withRecent ? recentGroup() : '') + popularGroup() + trendingGroup();
  panel.innerHTML = (notice ? notice.outerHTML : '') + (body ? hint + body : '');
  loadTrending(panel);
  return body !== '';
}

// --- Focus panel per search form -------------------------------------------------------------
function bindForm(form) {
  if (form.dataset.smartSearch) return;
  form.dataset.smartSearch = '1';

  const input = form.querySelector('input[name="q"]');
  const panel = form.querySelector('[data-search-panel]:not([data-search-static])');
  if (!input) return;

  form.addEventListener('submit', () => recent.add(input.value));
  if (!panel) return;

  const wrapper = form.closest('predictive-search') || form;

  const show = () => {
    if (input.value.trim()) return hide();
    panel.hidden = !renderPanel(panel, true);
    wrapper.toggleAttribute('data-search-panel-open', !panel.hidden);
  };
  const hide = () => {
    panel.hidden = true;
    wrapper.removeAttribute('data-search-panel-open');
  };

  input.addEventListener('focus', show);
  input.addEventListener('input', show);
  form.addEventListener('reset', () => setTimeout(() => document.activeElement === input && show()));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hide();
  });
  wrapper.addEventListener('focusout', () => {
    setTimeout(() => {
      if (!wrapper.contains(document.activeElement)) hide();
    });
  });
  // clicks on the panel's buttons keep the focus inside (Safari does not focus buttons)
  panel.addEventListener('mousedown', (e) => {
    if (e.target.closest('button')) e.preventDefault();
  });
  panel.addEventListener('click', (e) => {
    const remove = e.target.closest('[data-search-recent-remove]');
    const clear = e.target.closest('[data-search-recent-clear]');
    if (!remove && !clear) return;
    e.preventDefault();
    if (clear) recent.clear();
    else recent.remove(remove.dataset.searchRecentRemove);
    show();
    input.focus();
  });

  // Category picked in the header: re-filter the open live results
  const select = form.querySelector('[data-category-select]');
  if (select) {
    select.addEventListener('change', () => {
      const results = form.querySelector('[data-predictive-search]');
      if (results) enhanceResults(results, form);
    });
  }
}

// --- Live results ----------------------------------------------------------------------------
function highlight(el, words) {
  if (!words.length || el.dataset.smartHl) return;
  el.dataset.smartHl = '1';
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => {
    if (!re.test(node.nodeValue)) return;
    re.lastIndex = 0;
    const span = document.createElement('span');
    span.innerHTML = esc(node.nodeValue).replace(re, '<mark class="tm-search-hl">$1</mark>');
    node.replaceWith(...span.childNodes);
  });
}

function enhanceResults(results, form) {
  const input = form.querySelector('input[name="q"]');
  const q = input ? input.value.trim() : '';
  const words = q.split(/\s+/).filter((w) => w.length > 1).slice(0, 5);

  // 1. Highlight (the query suggestions are already styled by Shopify)
  results
    .querySelectorAll('.predictive-search__item-heading:not(.predictive-search__item-query-result)')
    .forEach((el) => highlight(el, words));

  // 2. Category scope
  const select = form.querySelector('[data-category-select]');
  const handle = select ? select.value : '';
  const items = results.querySelectorAll('[data-collections]');
  results.querySelectorAll('[data-search-scope]').forEach((n) => n.remove());
  let visible = 0;
  items.forEach((li) => {
    const keep = !handle || li.dataset.collections.includes(`,${handle},`);
    li.hidden = !keep;
    if (keep) visible += 1;
  });
  if (handle && items.length) {
    const name = select.options[select.selectedIndex].text.trim();
    const text = (visible ? config.strings.categoryNote : config.strings.categoryNone) || '';
    const list = items[0].closest('ul');
    if (text && list) {
      list.insertAdjacentHTML(
        'beforebegin',
        `<p class="tm-search-scope${visible ? '' : ' is-empty'}" data-search-scope>${esc(text).replace('[category]', `<strong>${esc(name)}</strong>`)}</p>`
      );
    }
  }

  // 3. Nothing found
  results.querySelectorAll('[data-search-panel][data-search-static]:not([data-smart-filled])').forEach((panel) => {
    panel.dataset.smartFilled = '1';
    renderPanel(panel, false);
  });
}

function watchResults(results) {
  if (results.dataset.smartWatch) return;
  results.dataset.smartWatch = '1';
  const form = results.closest('form');
  if (!form) return;
  new MutationObserver(() => enhanceResults(results, form)).observe(results, { childList: true });
}

// --- Animated placeholder --------------------------------------------------------------------
function typePlaceholder(input) {
  if (input.dataset.smartTyping) return;
  input.dataset.smartTyping = '1';
  const base = input.getAttribute('placeholder') || '';
  const prefix = config.strings.typingPrefix ? `${config.strings.typingPrefix} ` : '';
  let term = 0;
  let pos = 0;
  let deleting = false;

  const tick = () => {
    if (document.activeElement === input || input.value || document.hidden) {
      input.setAttribute('placeholder', base);
      setTimeout(tick, 1500);
      return;
    }
    const word = config.popular[term];
    pos += deleting ? -1 : 1;
    input.setAttribute('placeholder', `${prefix}"${word.slice(0, pos)}"`);
    let wait = deleting ? 45 : 95;
    if (!deleting && pos >= word.length) {
      deleting = true;
      wait = 1800;
    } else if (deleting && pos <= 0) {
      deleting = false;
      term = (term + 1) % config.popular.length;
      wait = 350;
    }
    setTimeout(tick, wait);
  };
  setTimeout(tick, 1200);
}

// --- "/" shortcut ----------------------------------------------------------------------------
function onShortcut(e) {
  if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;

  const visible = [...document.querySelectorAll('.header-middle__search-input')].find((el) => el.offsetParent !== null);
  if (visible) {
    e.preventDefault();
    visible.focus();
    return;
  }
  const toggle = [...document.querySelectorAll('.header-search-toggle__btn, [data-mobile-search-open]')].find(
    (el) => el.offsetParent !== null
  );
  if (!toggle) return;
  e.preventDefault();
  toggle.click();
  setTimeout(() => {
    const input = [...document.querySelectorAll('.header-middle__search-input, [data-mobile-search-input]')].find(
      (el) => el.offsetParent !== null
    );
    if (input) input.focus();
  }, 120);
}

// --- Init ------------------------------------------------------------------------------------
function init() {
  if (!config) config = readConfig();
  if (!config) return;

  document.querySelectorAll('form[role="search"], form[action$="/search"]').forEach(bindForm);
  document.querySelectorAll('[data-predictive-search]').forEach(watchResults);

  // Search page: remember the terms (forget them when nothing was found), fill the
  // "nothing found" suggestions
  const params = new URLSearchParams(window.location.search);
  if (/\/search$/.test(window.location.pathname) && params.get('q') && !document.body.dataset.smartRecent) {
    document.body.dataset.smartRecent = '1';
    const term = params.get('q').trim();
    if (document.querySelector('.tm-search__empty')) recent.remove(term);
    else recent.add(term);
  }
  document.querySelectorAll('.tm-search-panel--page:not([data-smart-filled])').forEach((panel) => {
    panel.dataset.smartFilled = '1';
    renderPanel(panel, false);
  });

  if (config.typing && config.popular.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document
      .querySelectorAll('.header-middle__search-input, .header-mobile__search-input')
      .forEach(typePlaceholder);
  }

  if (config.shortcut && !document.documentElement.dataset.smartShortcut) {
    document.documentElement.dataset.smartShortcut = '1';
    document.addEventListener('keydown', onShortcut);
  }
}

export default { init };
