// Shared UI helpers: safe HTML templates, formatting, toasts, modals, icons, budget meter.
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Safe(s);
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
const part = (v) => (v == null || v === false ? '' : v instanceof Safe ? v.s : esc(v));

/** Tagged template: every interpolated value is HTML-escaped unless wrapped with raw()/another html`` (XSS protection). */
export function html(strings, ...vals) {
  let out = '';
  strings.forEach((s, i) => {
    out += s;
    if (i < vals.length) out += Array.isArray(vals[i]) ? vals[i].map(part).join('') : part(vals[i]);
  });
  return new Safe(out);
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const inrFmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inrWhole = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const inr = (n) => inrFmt.format(n);
export const inrShort = (n) => inrWhole.format(n);
export const fmtDate = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
export const monthLabel = (key, opts = { month: 'long', year: 'numeric' }) => new Date(key + '-01T00:00:00').toLocaleDateString('en-IN', opts);
const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());

const ICONS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 115 .3c0 1.7-2.5 2-2.5 3.7"/><circle cx="12" cy="17" r=".6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  logout: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alert: '<path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5"/><circle cx="12" cy="18" r=".6"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
  file: '<path d="M6 3h8l4 4v14H6V3z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
};
export const icon = (name, size = 20) =>
  raw(`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`);

export function toast(message, type = 'success', ms = 4200) {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = `<span class="toast-ico">${icon(type === 'success' ? 'check' : 'alert', 18)}</span><span></span>`;
  el.lastChild.textContent = message;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 250); }, ms);
}

export function openModal({ title, body, wide = false, onMount }) {
  const root = $('#modal-root');
  const prevFocus = document.activeElement;
  root.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = html`<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${title}">
      <header class="modal-head"><h2>${title}</h2><button class="icon-btn" data-close aria-label="Close">${icon('close')}</button></header>
      <div class="modal-body">${body}</div></div>`.toString();
  root.appendChild(wrap);
  document.body.classList.add('modal-open');
  const close = () => {
    wrap.remove(); document.body.classList.remove('modal-open');
    document.removeEventListener('keydown', onKey); prevFocus?.focus?.();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
  $$('[data-close]', wrap).forEach((b) => b.addEventListener('click', close));
  onMount?.(wrap.querySelector('.modal'), close);
  (wrap.querySelector('[autofocus]') || wrap.querySelector('input,select,button'))?.focus();
  return close;
}

/** Confirmation prompt (SRS 5.2: no deletion without explicit confirmation). */
export function confirmDialog({ title, message, confirmText = 'Delete', danger = true }) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v, close) => { if (!done) { done = true; resolve(v); close?.(); } };
    const close = openModal({
      title, body: html`<p class="muted">${message}</p>
        <div class="modal-actions"><button class="btn ghost" data-no>Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" data-yes>${confirmText}</button></div>`,
      onMount: (m, c) => {
        $('[data-no]', m).addEventListener('click', () => finish(false, c));
        $('[data-yes]', m).addEventListener('click', () => finish(true, c));
        $('[data-yes]', m).focus();
      },
    });
    new MutationObserver((_, obs) => { if (!$('#modal-root').firstChild) { finish(false); obs.disconnect(); } })
      .observe($('#modal-root'), { childList: true });
    void close;
  });
}

/** Budget meter with a marker at 80% (warning threshold) - SRS 4.4. */
export function meter(item, { compact = false } = {}) {
  const pct = Math.min(100, item.percent);
  const label = item.status === 'exceeded' ? `Over by ${inr(-item.remaining)}`
    : item.status === 'warning' ? `${item.percent}% used - close to the limit` : `${item.percent}% used`;
  return html`<div class="meter ${item.status} ${compact ? 'compact' : ''}">
    <div class="meter-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" aria-label="${item.categoryName} budget">
      <div class="meter-fill" style="width:${pct}%"></div><span class="meter-mark" title="80% warning point"></span>
    </div>
    <div class="meter-meta"><span>${inr(item.spent)} of ${inr(item.limit)}</span><strong>${label}</strong></div></div>`;
}

export const emptyState = (title, text, action) => html`<div class="empty"><div class="empty-art">${icon('file', 28)}</div><h3>${title}</h3><p class="muted">${text}</p>${action}</div>`;

export function showFieldErrors(form, details = {}) {
  $$('[data-err]', form).forEach((e) => { e.textContent = ''; });
  $$('.invalid', form).forEach((e) => e.classList.remove('invalid'));
  let first = null;
  Object.entries(details).forEach(([name, msg]) => {
    const input = form.elements[name]; const err = $(`[data-err="${name}"]`, form);
    if (err) err.textContent = msg;
    if (input) { input.classList?.add('invalid'); first ||= input; }
  });
  first?.focus?.();
}
