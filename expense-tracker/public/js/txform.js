// Add / edit transaction modal (SRS 4.2, REQ 4.2-1..3) - used from every page.
import { api } from './api.js';
import { html, $, openModal, toast, todayISO, showFieldErrors, inr } from './ui.js';

export async function openTransactionForm({ tx = null, type = 'expense', onSaved } = {}) {
  let categories;
  try { categories = (await api('/categories')).categories; }
  catch (e) { toast(e.message, 'error'); return; }
  const t = tx || { type, amount: '', date: todayISO(), note: '', categoryId: '' };

  openModal({
    title: tx ? 'Edit transaction' : 'Add transaction',
    body: html`<form novalidate>
      <div class="field"><span class="label">Type</span>
        <div class="seg" role="radiogroup" aria-label="Transaction type">
          <label><input type="radio" name="type" value="expense" ${t.type === 'expense' ? 'checked' : ''}><span>Expense</span></label>
          <label><input type="radio" name="type" value="income" ${t.type === 'income' ? 'checked' : ''}><span>Income</span></label>
        </div></div>
      <div class="row">
        <div class="field"><label for="f-amount">Amount (&#8377;)</label>
          <input class="input" id="f-amount" name="amount" type="number" inputmode="decimal" step="0.01" min="0.01" placeholder="0.00" value="${t.amount}" autofocus>
          <span class="err" data-err="amount"></span></div>
        <div class="field"><label for="f-date">Date</label>
          <input class="input" id="f-date" name="date" type="date" value="${t.date}"><span class="err" data-err="date"></span></div>
      </div>
      <div class="field"><label for="f-cat">Category</label>
        <select class="input" id="f-cat" name="categoryId"><option value="">Choose a category</option>
          ${categories.map((c) => html`<option value="${c.id}" ${String(c.id) === String(t.categoryId) ? 'selected' : ''}>${c.name}</option>`)}
        </select><span class="err" data-err="categoryId"></span></div>
      <div class="field"><label for="f-note">Note <span class="muted">(optional)</span></label>
        <input class="input" id="f-note" name="note" maxlength="200" placeholder="e.g. Lunch with friends" value="${t.note}"></div>
      <div class="form-alert" data-form-alert></div>
      <div class="modal-actions"><button type="button" class="btn ghost" data-close>Cancel</button>
        <button class="btn primary" type="submit">${tx ? 'Save changes' : 'Add transaction'}</button></div>
    </form>`,
    onMount(modal, close) {
      const form = $('form', modal);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(form));
        const errors = {};
        if (!(Number(v.amount) > 0)) errors.amount = 'Enter an amount greater than 0.';
        if (!v.date) errors.date = 'Choose a date.';
        if (!v.categoryId) errors.categoryId = 'Choose a category.';
        showFieldErrors(form, errors);
        if (Object.keys(errors).length) return;
        const btn = $('[type=submit]', form); btn.disabled = true;
        try {
          const body = { type: v.type, amount: Number(v.amount), date: v.date, categoryId: Number(v.categoryId), note: v.note };
          const res = tx ? await api(`/transactions/${tx.id}`, { method: 'PUT', body }) : await api('/transactions', { method: 'POST', body });
          close();
          toast(tx ? 'Transaction updated.' : 'Transaction added.');
          if (body.type === 'expense') {
            const hit = res.alerts.filter((a) => a.categoryId == null || a.categoryId === body.categoryId).sort((a, b) => b.percent - a.percent)[0];
            if (hit) toast(hit.status === 'exceeded'
              ? `Over budget: ${hit.categoryName} is ${inr(-hit.remaining)} over its limit.`
              : `Heads up: ${hit.categoryName} budget is ${hit.percent}% used.`, hit.status === 'exceeded' ? 'error' : 'warning', 6000);
          }
          onSaved?.();
        } catch (err) {
          btn.disabled = false;
          showFieldErrors(form, err.details);
          $('[data-form-alert]', form).textContent = err.message;
        }
      });
    },
  });
}
