import { api } from '../api.js';
import { html, $, icon, inr, fmtDate, monthLabel, meter, emptyState } from '../ui.js';
import { openTransactionForm } from '../txform.js';

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export default async function dashboard(view, ctx) {
  const d = await api('/dashboard');
  const first = ctx.state.user.name.split(' ')[0];
  const o = d.overall;
  view.innerHTML = html`
    <div class="page-head"><div><h1>${greet()}, ${first}</h1><p>Here is your money for ${monthLabel(d.month)}.</p></div>
      <div class="actions"><button class="btn primary" id="add-exp">${icon('plus', 18)}Add expense</button><button class="btn ghost" id="add-inc">Add income</button></div></div>

    ${d.alerts.map((a) => html`<div class="banner ${a.status}" role="alert">${icon('alert', 22)}<div>
      <b>${a.status === 'exceeded' ? `Over budget: ${a.categoryName}` : `Close to your limit: ${a.categoryName}`}</b>
      You have spent ${inr(a.spent)} of ${inr(a.limit)} (${a.percent}%). ${a.status === 'exceeded' ? `That is ${inr(-a.remaining)} over.` : `${inr(a.remaining)} left this month.`}
      <a href="#/budget">Review budget</a></div></div>`)}

    ${d.recent.length === 0 ? html`<div class="card welcome"><h3>Welcome to Kharcha. Let's get you started.</h3>
      <p class="muted">Two quick steps and your dashboard comes alive.</p>
      <div class="checklist"><a href="#/dashboard" id="wel-add">${icon('plus', 18)}Add your first expense</a><a href="#/budget">${icon('target', 18)}Set a monthly budget</a><a href="#/help">${icon('help', 18)}Read the quick guide</a></div></div>` : ''}

    <div class="grid g4 keep2" style="margin-bottom:18px">
      <div class="card stat"><div class="k">Spent this month</div><div class="v">${inr(d.totalSpent)}</div><div class="s">Expenses from ${monthLabel(d.month, { month: 'short' })} 1</div></div>
      <div class="card stat ${o && o.remaining < 0 ? 'bad' : ''}"><div class="k">Remaining budget</div>
        ${o ? html`<div class="v">${inr(o.remaining)}</div><div class="s">of ${inr(o.limit)} overall budget</div>`
            : html`<div class="v" style="font-size:20px">Not set</div><div class="s"><a href="#/budget">Set a monthly budget</a></div>`}</div>
      <div class="card stat"><div class="k">Top category</div>
        ${d.topCategory ? html`<div class="v">${d.topCategory.name}</div><div class="s">${inr(d.topCategory.total)} this month</div>` : html`<div class="v" style="font-size:20px">No spending yet</div><div class="s">Add an expense to see it</div>`}</div>
      <div class="card stat ${d.net >= 0 && d.totalIncome > 0 ? 'good' : ''}"><div class="k">Income this month</div><div class="v">${inr(d.totalIncome)}</div><div class="s">Net ${d.net < 0 ? '-' : ''}${inr(Math.abs(d.net))}</div></div>
    </div>

    <div class="grid g-main">
      <section class="card"><div class="card-head"><h2>Recent transactions</h2><a class="btn ghost sm" href="#/transactions">View all</a></div>
        ${d.recent.length ? html`<ul class="tx-list">${d.recent.map((t) => html`<li>
            <span class="tx-dot ${t.type}">${t.categoryName[0]}</span>
            <div class="tx-main"><b>${t.categoryName}</b><span>${fmtDate(t.date)}${t.note ? ' - ' + t.note : ''}</span></div>
            <span class="tx-amt ${t.type}">${t.type === 'income' ? '+' : '-'} ${inr(t.amount)}</span></li>`)}</ul>`
          : emptyState('No transactions yet', 'Your latest entries will appear here.', html`<button class="btn primary" id="empty-add">Add your first transaction</button>`)}
      </section>
      <section class="card"><div class="card-head"><h2>Budget status</h2><a class="btn ghost sm" href="#/budget">Manage</a></div>
        ${d.budgets.length ? html`<div style="display:grid;gap:18px">${d.budgets.slice(0, 5).map((b) => html`<div><b>${b.categoryName === 'Overall' ? 'Overall budget' : b.categoryName}</b>${meter(b, { compact: true })}</div>`)}</div>`
          : emptyState('No budgets yet', 'Set a limit to get warnings before you overspend.', html`<a class="btn primary" href="#/budget">Set a budget</a>`)}
      </section>
    </div>`.toString();
  const refresh = () => ctx.refresh();
  $('#add-exp', view).addEventListener('click', () => openTransactionForm({ type: 'expense', onSaved: refresh }));
  $('#add-inc', view).addEventListener('click', () => openTransactionForm({ type: 'income', onSaved: refresh }));
  $('#wel-add', view)?.addEventListener('click', (e) => { e.preventDefault(); openTransactionForm({ onSaved: refresh }); });
  $('#empty-add', view)?.addEventListener('click', () => openTransactionForm({ onSaved: refresh }));
}
