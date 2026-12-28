// App shell + hash router. Public pages: landing, login, register. Protected pages need a JWT (SRS 5.3).
import { api, session } from './api.js';
import { html, $, $$, icon, toast } from './ui.js';
import { openTransactionForm } from './txform.js';
import landing from './pages/landing.js';
import { login, register } from './pages/auth.js';
import dashboard from './pages/dashboard.js';
import transactions from './pages/transactions.js';
import categories from './pages/categories.js';
import budget from './pages/budget.js';
import reports from './pages/reports.js';
import profile from './pages/profile.js';
import help from './pages/help.js';

const state = { user: null };
const PUBLIC = { '/': landing, '/login': login, '/register': register };
const APP = {
  '/dashboard': { title: 'Dashboard', icon: 'home', page: dashboard },
  '/transactions': { title: 'Transactions', icon: 'list', page: transactions },
  '/categories': { title: 'Categories', icon: 'tag', page: categories },
  '/budget': { title: 'Budget', icon: 'target', page: budget },
  '/reports': { title: 'Reports', icon: 'chart', page: reports },
  '/profile': { title: 'Profile', icon: 'user', page: profile },
  '/help': { title: 'Help', icon: 'help', page: help },
};

const ctx = {
  state,
  go: (h) => { location.hash = h; },
  refresh: () => route(),
  setSession(token, user) { session.set(token); state.user = user; },
  async logout() {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* token may already be invalid */ }
    session.clear(); state.user = null;
    toast('You have been logged out.');
    location.hash = '#/login';
  },
};

function parseHash() {
  const [path, query = ''] = (location.hash.slice(1) || '/').split('?');
  return { path: path || '/', params: new URLSearchParams(query) };
}

async function guarded(fn, view) {
  try { await fn(); }
  catch (err) {
    if (err.status === 401) return;
    view.innerHTML = html`<div class="card empty"><h3>We could not load this page</h3><p class="muted">${err.message}</p><button class="btn primary" id="retry">Try again</button></div>`.toString();
    $('#retry', view)?.addEventListener('click', () => route());
  }
}

function renderPublic(path) {
  const loggedIn = !!state.user;
  $('#app').innerHTML = html`
    <header class="pub-top"><div class="in">
      <a class="brand" href="#/"><span class="mark">&#8377;</span>Kharcha</a>
      <nav><a href="#/">Home</a><a href="#/" data-jump="features">Features</a><a href="#/" data-jump="privacy">Privacy</a></nav>
      <div class="cta">${loggedIn
        ? html`<a class="btn primary" href="#/dashboard">Open dashboard</a>`
        : html`<a class="btn ghost" href="#/login">Log in</a><a class="btn primary" href="#/register">Create account</a>`}</div>
    </div></header><main id="view"></main>`.toString();
  $$('[data-jump]').forEach((a) => a.addEventListener('click', (e) => {
    if (location.hash === '#/' || location.hash === '') { e.preventDefault(); document.getElementById(a.dataset.jump)?.scrollIntoView({ behavior: 'smooth' }); }
    else setTimeout(() => document.getElementById(a.dataset.jump)?.scrollIntoView(), 80);
  }));
  return $('#view');
}

function renderShell(path) {
  if (!$('.shell')) {
    const u = state.user;
    $('#app').innerHTML = html`
      <div class="shell">
        <aside class="side" aria-label="Main navigation">
          <a class="brand" href="#/dashboard"><span class="mark">&#8377;</span>Kharcha</a>
          <nav class="nav">${Object.entries(APP).map(([p, r]) => html`<a href="#${p}" data-path="${p}">${icon(r.icon)}${r.title}</a>`)}</nav>
          <div class="side-foot">
            <button class="btn gold" id="side-add">${icon('plus', 18)}Add transaction</button>
            <div class="me"><span class="avatar" id="me-av">${u.name[0].toUpperCase()}</span><div style="min-width:0"><b id="me-name">${u.name}</b><small>${u.email}</small></div></div>
            <button class="btn ghost sm" id="logout">${icon('logout', 16)}Log out</button>
          </div>
        </aside>
        <div class="scrim" id="scrim"></div>
        <div>
          <div class="mobile-bar"><a class="brand" href="#/dashboard"><span class="mark">&#8377;</span>Kharcha</a>
            <button class="icon-btn" id="menu" aria-label="Open menu">${icon('menu', 24)}</button></div>
          <main class="main" id="view"></main>
        </div>
        <button class="fab" id="fab" aria-label="Add transaction">${icon('plus', 26)}</button>
      </div>`.toString();
    const shell = $('.shell');
    $('#menu').addEventListener('click', () => shell.classList.toggle('nav-open'));
    $('#scrim').addEventListener('click', () => shell.classList.remove('nav-open'));
    $('.nav').addEventListener('click', () => shell.classList.remove('nav-open'));
    $('#logout').addEventListener('click', () => ctx.logout());
    const add = () => openTransactionForm({ onSaved: () => route() });
    $('#side-add').addEventListener('click', () => { shell.classList.remove('nav-open'); add(); });
    $('#fab').addEventListener('click', add);
  }
  $('#me-name').textContent = state.user.name;
  $('#me-av').textContent = state.user.name[0].toUpperCase();
  $$('.nav a').forEach((a) => { const on = a.dataset.path === path; a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  const old = $('#view');
  const fresh = document.createElement('main');
  fresh.className = 'main'; fresh.id = 'view';
  old.replaceWith(fresh);
  return fresh;
}

async function route() {
  const { path, params } = parseHash();
  if (session.token && !state.user) {
    try { state.user = (await api('/auth/me')).user; } catch { session.clear(); }
  }
  if (APP[path]) {
    if (!state.user) { location.hash = '#/login'; return; }
    const view = renderShell(path);
    document.title = `${APP[path].title} - Kharcha`;
    view.innerHTML = '<div class="skeleton" style="height:48px;width:240px;margin-bottom:20px"></div><div class="grid g4"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>';
    await guarded(() => APP[path].page(view, { ...ctx, params }), view);
  } else if (PUBLIC[path]) {
    if (state.user && path !== '/') { location.hash = '#/dashboard'; return; }
    const view = renderPublic(path);
    document.title = path === '/login' ? 'Log in - Kharcha' : path === '/register' ? 'Create account - Kharcha' : 'Kharcha - Personal Expense Tracker';
    await guarded(() => PUBLIC[path](view, ctx), view);
    window.scrollTo(0, 0);
  } else {
    location.hash = state.user ? '#/dashboard' : '#/';
  }
}

window.addEventListener('hashchange', route);
window.addEventListener('kharcha:unauthorized', () => {
  state.user = null; toast('Your session ended. Please log in again.', 'error'); location.hash = '#/login';
});
route();
