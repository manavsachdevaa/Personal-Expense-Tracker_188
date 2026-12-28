import { html, $, icon, inrShort, meter } from '../ui.js';
import { openPrivacy } from '../privacy.js';

const FEATURES = [
  ['list', 'Track every transaction', 'Add income and expenses with amount, category, date and an optional note. Edit or delete any time.'],
  ['tag', 'Your own categories', 'Food, Travel, Bills and more come ready. Add custom ones like Gym or Pocket money.'],
  ['target', 'Budgets that warn you', 'Set a monthly limit overall or per category. Get a warning at 80% and an alert when you cross 100%.'],
  ['search', 'Find anything fast', 'Filter by day, week, month, category or any date range. Sort by date, amount or category.'],
  ['chart', 'Reports you can read', 'A category pie chart and a month-by-month trend show where your money goes.'],
  ['download', 'Export when you need it', 'Download your transactions as CSV or a summary report as PDF, matching your filters.'],
];

export default async function landing(view, ctx) {
  const BUDGET = 10000;
  view.innerHTML = html`
  <div class="wrap">
    <section class="hero">
      <div>
        <h1>Know where every rupee went.</h1>
        <p class="lead">Kharcha records your income and spending, warns you before a budget runs out, and shows your month at a glance. Free, private and built for students.</p>
        <div class="actions">${ctx.state.user
          ? html`<a class="btn primary lg" href="#/dashboard">Open dashboard</a>`
          : html`<a class="btn primary lg" href="#/register">Create free account</a><a class="btn ghost lg" href="#/login">Log in</a>`}</div>
        <small>Add your first expense in under two minutes.</small>
      </div>
      <div class="ledger" aria-label="Interactive budget example">
        <h3>Try it: this month's food budget</h3>
        <div class="big" id="demo-spent">${inrShort(6800)} <small>spent of ${inrShort(BUDGET)}</small></div>
        <div id="demo-meter"></div>
        <div class="state" id="demo-state" aria-live="polite"></div>
        <input type="range" id="demo-range" min="0" max="12500" step="100" value="6800" aria-label="Amount spent so far">
        <div class="tryit">Drag to spend. The marker shows the 80% warning point.</div>
      </div>
    </section>
  </div>
  <div class="wrap section" id="features">
    <h2>Everything a personal budget needs</h2>
    <p class="sub">No accounting knowledge required. Kharcha keeps to the essentials so you actually use it.</p>
    <div class="feat">${FEATURES.map(([i, t, d]) => html`<div class="card"><div class="ico">${icon(i, 22)}</div><h3>${t}</h3><p class="muted">${d}</p></div>`)}</div>
  </div>
  <div class="wrap section">
    <h2>How it works</h2><p class="sub">Three steps, then it runs itself.</p>
    <ol class="steps">
      <li><b>Create your account</b>Sign up with your name, email and a password. Default categories are added for you.</li>
      <li><b>Record what you spend</b>Use the add button on any screen. Pick a category, amount and date.</li>
      <li><b>Set a budget and watch it</b>Kharcha warns you at 80% and flags it clearly when you go over. Budgets reset every month.</li>
    </ol>
  </div>
  <div class="wrap section" id="privacy">
    <div class="privacy-box"><div style="color:var(--brand)">${icon('shield', 30)}</div>
      <div><h3 style="margin-bottom:6px">Your data stays yours</h3>
      <p class="muted">Your records are used only to show you your own spending. They are never shared with third parties, and passwords are stored as salted one-way hashes.
      <a href="#/" id="open-privacy">Read the privacy notice</a>.</p></div></div>
  </div>
  <footer class="pub-foot"><div class="wrap"><span>Kharcha - Personal Expense Tracker &middot; Version 1.0</span>
    <span>Software Engineering project, KIET Deemed To Be University</span></div></footer>`.toString();

  const range = $('#demo-range', view);
  const paint = () => {
    const spent = Number(range.value);
    const ratio = spent / BUDGET;
    const status = ratio > 1 ? 'exceeded' : ratio >= 0.8 ? 'warning' : 'ok';
    const item = { categoryName: 'Food', spent, limit: BUDGET, remaining: BUDGET - spent, percent: Math.round(ratio * 1000) / 10, status };
    $('#demo-spent', view).innerHTML = `${inrShort(spent)} <small>spent of ${inrShort(BUDGET)}</small>`;
    $('#demo-meter', view).innerHTML = meter(item).toString();
    $('#demo-meter .meter-meta', view).remove();
    $('#demo-state', view).textContent = status === 'exceeded' ? `Over budget by ${inrShort(spent - BUDGET)}`
      : status === 'warning' ? 'Warning: 80% of your budget is used' : `On track - ${inrShort(BUDGET - spent)} left`;
    $('.ledger', view).dataset.status = status;
  };
  range.addEventListener('input', paint); paint();
  $('#open-privacy', view).addEventListener('click', (e) => { e.preventDefault(); openPrivacy(); });
}
