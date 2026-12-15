// Estimated delivery dates + "Order within …" cutoff countdown + holiday deadline.
//
// Markup: snippets/delivery-estimate.liquid → [data-delivery-estimate] (product page,
// quick view, mini cart, cart page). Store rules: Theme settings → "Delivery estimate",
// printed once as JSON by layout/theme.liquid (#TmDeliveryConfig).
//
// All dates are computed on the store's wall clock: the store's UTC offset comes from
// Liquid ('now' | date: '%z'), so every shopper sees the same cutoff whatever their own
// time zone. Dates are kept as UTC-midnight timestamps of store-local days and formatted
// with timeZone 'UTC' in the storefront language (Intl).
//
// Elements injected later (quick view, cart drawer re-render, cart page) are picked up by
// a debounced MutationObserver; one shared 30 s timer keeps the countdowns fresh.

const DAY = 86400000;
const HOUR = 3600000;

let config = null;
let timer = null;
let observer = null;

function readConfig() {
  const el = document.getElementById('TmDeliveryConfig');
  if (!el) return null;
  try {
    const c = JSON.parse(el.textContent);
    // "+0700" / "-0330" → minutes east of UTC
    const m = String(c.tz || '+0000').match(/([+-])(\d{2}):?(\d{2})/);
    c.tzMinutes = m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
    c.holidaySet = new Set();
    const pad = (n) => String(n).padStart(2, '0');
    String(c.holidays || '').split(/[\s,;]+/).forEach((d) => {
      const iso = d.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      const yearly = d.match(/^(\d{1,2})-(\d{1,2})$/);
      if (iso) c.holidaySet.add(`${iso[1]}-${pad(iso[2])}-${pad(iso[3])}`);
      else if (yearly) c.holidaySet.add(`${pad(yearly[1])}-${pad(yearly[2])}`);
    });
    c.workdays = c.days === 'all' ? [0, 1, 2, 3, 4, 5, 6] : c.days === 'mon_sat' ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];
    c.cutoff = Math.min(24, Math.max(0, Number(c.cutoff) || 0));
    // `t` output is HTML-escaped (l&#39;ordre): decode once, fill() escapes again
    const decode = (s) => { const t = document.createElement('textarea'); t.innerHTML = s || ''; return t.value; };
    c.strings = Object.fromEntries(Object.entries(c.strings || {}).map(([k, v]) => [k, decode(v)]));
    return c;
  } catch (e) {
    return null;
  }
}

// --- store-local calendar helpers (timestamps = UTC midnight of a store-local day) ---
const storeNow = () => Date.now() + config.tzMinutes * 60000;
const dayStart = (t) => Math.floor(t / DAY) * DAY;
const isoDay = (t) => new Date(t).toISOString().slice(0, 10);

function isWorkday(t) {
  const iso = isoDay(t);
  if (config.holidaySet.has(iso) || config.holidaySet.has(iso.slice(5))) return false;
  return config.workdays.includes(new Date(t).getUTCDay());
}

function nextWorkday(t) {
  let d = t + DAY;
  for (let i = 0; i < 400 && !isWorkday(d); i += 1) d += DAY;
  return d;
}

function addWorkdays(t, n) {
  let d = t;
  for (let i = 0; i < n; i += 1) d = nextWorkday(d);
  return d;
}

// Order placed at `now` (store wall clock) → order day, its cutoff, delivery window
function estimate(now, processing, min, max) {
  const today = dayStart(now);
  const orderDay = isWorkday(today) && now < today + config.cutoff * HOUR ? today : nextWorkday(today);
  const shipDay = addWorkdays(orderDay, processing);
  return {
    orderDay,
    cutoffAt: orderDay + config.cutoff * HOUR,
    from: addWorkdays(shipDay, min),
    to: addWorkdays(shipDay, max),
  };
}

// Last order day that still arrives by `target`: walk forward until the window ends after it
function lastOrderDay(now, target, processing, min, max) {
  let last = null;
  for (let i = 0; i < 120; i += 1) {
    const at = i === 0 ? now : dayStart(now) + i * DAY; // later days: ordered before their cutoff
    const est = estimate(at, processing, min, max);
    if (est.to > target) break;
    last = est.orderDay;
  }
  return last;
}

// --- formatting ---
let dateFmt = null;
function formatter() {
  if (dateFmt) return dateFmt;
  const opts = {
    long: { weekday: 'long', month: 'long', day: 'numeric' },
    numeric: { day: 'numeric', month: 'numeric' },
    short: { weekday: 'short', month: 'short', day: 'numeric' },
  }[config.format] || { weekday: 'short', month: 'short', day: 'numeric' };
  try {
    dateFmt = new Intl.DateTimeFormat(config.locale || document.documentElement.lang || undefined, { ...opts, timeZone: 'UTC' });
  } catch (e) {
    dateFmt = new Intl.DateTimeFormat(undefined, { ...opts, timeZone: 'UTC' });
  }
  return dateFmt;
}

const fmtDate = (t) => formatter().format(new Date(t));

function fmtRange(a, b) {
  if (a === b) return fmtDate(a);
  const f = formatter();
  if (typeof f.formatRange === 'function') {
    try { return f.formatRange(new Date(a), new Date(b)); } catch (e) { /* fall through */ }
  }
  return `${fmtDate(a)} – ${fmtDate(b)}`;
}

function fmtDuration(ms) {
  const total = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return (config.strings.minutes || '[minutes]m').replace('[minutes]', m);
  return (config.strings.hoursMinutes || '[hours]h [minutes]m').replace('[hours]', h).replace('[minutes]', m);
}

const escapeHtml = (str) => String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// "Order within [time] and get it by [date]" → HTML with each value in <strong>
const fill = (template, values) => escapeHtml(template || '')
  .replace(/\[(\w+)\]/g, (all, key) => (key in values ? `<strong>${escapeHtml(values[key])}</strong>` : all));

const num = (v, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

function render(el) {
  const processing = num(el.dataset.processing, num(config.processing, 1));
  let min = num(el.dataset.min, num(config.min, 3));
  let max = num(el.dataset.max, num(config.max, 5));
  if (max < min) [min, max] = [max, min];

  const now = storeNow();
  const est = estimate(now, processing, min, max);

  const range = el.querySelector('[data-delivery-range]');
  if (range) range.textContent = fmtRange(est.from, est.to);

  const countdown = el.querySelector('[data-delivery-countdown]');
  if (countdown) {
    const left = est.cutoffAt - now;
    const show = !!config.countdown && left > 0 && left <= 24 * HOUR;
    countdown.hidden = !show;
    if (show) {
      countdown.querySelector('[data-delivery-countdown-text]').innerHTML = fill(config.strings.orderWithin, {
        time: fmtDuration(left),
        date: fmtDate(est.from),
      });
    }
  }

  const deadline = el.querySelector('[data-delivery-deadline]');
  if (deadline) {
    let show = false;
    const d = config.deadline || {};
    const target = String(d.date || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (target && d.text) {
      const targetDay = Date.UTC(Number(target[1]), Number(target[2]) - 1, Number(target[3]));
      const last = lastOrderDay(now, targetDay, processing, min, max);
      show = last !== null && last - dayStart(now) <= num(d.days, 21) * DAY;
      if (show) deadline.querySelector('[data-delivery-deadline-text]').innerHTML = fill(d.text, { date: fmtDate(last) });
    }
    deadline.hidden = !show;
  }

  el.hidden = false;
  el.dataset.deliveryReady = '1';
}

function renderAll() {
  if (config) document.querySelectorAll('[data-delivery-estimate]').forEach(render);
}

function renderNew() {
  if (config) document.querySelectorAll('[data-delivery-estimate]:not([data-delivery-ready])').forEach(render);
}

export default {
  init() {
    config = readConfig(); // re-read: the theme editor may have changed the settings
    dateFmt = null;
    if (!config) return;
    renderAll();
    if (!timer) timer = setInterval(renderAll, 30000);
    if (!observer && 'MutationObserver' in window) {
      let queued = false;
      observer = new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; renderNew(); });
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  },
  refresh: renderAll,
};
