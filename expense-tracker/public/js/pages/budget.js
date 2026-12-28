import { api } from '../api.js';
import { html, $, $$, inr, toast, meter, monthLabel, showFieldErrors } from '../ui.js';

export default async function budget(view, ctx) {
  const [b, { categories }] = await Promise.all([api('/budgets'), api('/categories')]);
  const byCat = new Map(b.items.map((i) => [i.categoryId, i]));
  const overall = byCat.get(null);
  const next = new Date(Number(b.month.slice(0, 4)), Number(b.month.slice(5)), 1).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });

  const setForm = (cid, item) => html`<form class="set" data-cid="${cid ?? ''}" novalidate>
      <input class="input" name="amount" type="number" step="0.01" min="0.01" inputmode="decimal" placeholder="Limit in &#8377;" value="${item ? item.limit : ''}" aria-label="Monthly limit">
      <button class="btn primary sm" type="submit">${item ? 'Update' : 'Set limit'}</button>
      ${item ? html`<button class="btn ghost sm" type="button" data-remove="${item.id}">Remove</button>` : ''}</form>`;

  view.innerHTML = html`
    <div class="page-head"><div><h1>Budget</h1><p>Limits for ${monthLabel(b.month)}. Spending resets automatically on ${next}.</p></div></div>
    <section class="card" style="margin-bottom:18px"><div class="card-head"><h2>Overall monthly budget</h2></div>
      <div class="budget-row" style="padding-top:0"><div><b>All expenses</b><div class="muted small">Warns at 80%, alerts above 100%</div></div>
        <div>${overall ? meter(overall) : html`<span class="muted">No overall limit set yet.</span>`}</div>${setForm(null, overall)}</div>
      <span class="err" data-err="amount"></span></section>
    <section class="card"><div class="card-head"><h2>Per-category budgets</h2><span class="muted small">Optional</span></div>
      ${categories.map((c) => { const it = byCat.get(c.id); return html`<div class="budget-row"><div><b>${c.name}</b></div>
        <div>${it ? meter(it) : html`<span class="muted small">No limit</span>`}</div>${setForm(c.id, it)}</div>`; })}
    </section>`.toString();

  $$('form.set', view).forEach((form) => form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const amount = Number(form.amount.value);
    if (!(amount > 0)) { toast('Enter a limit greater than 0.', 'error'); form.amount.focus(); return; }
    try { await api('/budgets', { method: 'PUT', body: { categoryId: form.dataset.cid === '' ? null : Number(form.dataset.cid), amount } }); toast('Budget saved.'); ctx.refresh(); }
    catch (err) { toast(err.message, 'error'); }
  }));
  $$('[data-remove]', view).forEach((btn) => btn.addEventListener('click', async () => {
    try { await api(`/budgets/${btn.dataset.remove}`, { method: 'DELETE' }); toast('Budget removed.'); ctx.refresh(); } catch (err) { toast(err.message, 'error'); }
  }));
  void showFieldErrors;
}
