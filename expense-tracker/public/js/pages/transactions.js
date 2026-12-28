import { api, qs, download } from '../api.js';
import { html, $, $$, icon, inr, fmtDate, toast, confirmDialog, emptyState, toISO, todayISO } from '../ui.js';
import { openTransactionForm } from '../txform.js';

const PAGE = 10;
function periodRange(p) {
  const now = new Date();
  if (p === 'today') return { from: toISO(now), to: toISO(now) };
  if (p === 'week') { const day = (now.getDay() + 6) % 7; const a = new Date(now); a.setDate(now.getDate() - day); const b = new Date(a); b.setDate(a.getDate() + 6); return { from: toISO(a), to: toISO(b) }; }
  if (p === 'month') return { from: toISO(new Date(now.getFullYear(), now.getMonth(), 1)), to: toISO(new Date(now.getFullYear(), now.getMonth() + 1, 0)) };
  return { from: '', to: '' };
}

export default async function transactions(view, ctx) {
  const { categories } = await api('/categories');
  const f = { period: ctx.params.get('period') || 'month', from: '', to: '', categoryId: ctx.params.get('categoryId') || '', type: '', q: '', sort: 'date', order: 'desc' };
  let rows = [], page = 1;

  view.innerHTML = html`
    <div class="page-head"><div><h1>Transactions</h1><p>Every income and expense, filtered and sorted your way.</p></div>
      <div class="actions"><button class="btn ghost" id="exp-csv">${icon('download', 18)}CSV</button><button class="btn ghost" id="exp-pdf">${icon('download', 18)}PDF</button>
        <button class="btn primary" id="add">${icon('plus', 18)}Add transaction</button></div></div>
    <div class="card">
      <div class="chips" id="periods" role="group" aria-label="Period" style="margin-bottom:14px">
        ${[['today', 'Today'], ['week', 'This week'], ['month', 'This month'], ['all', 'All time'], ['custom', 'Custom range']].map(([k, l]) => html`<button class="chip" data-p="${k}">${l}</button>`)}</div>
      <div class="filters">
        <div class="field" data-custom><label for="t-from">From</label><input class="input" type="date" id="t-from"></div>
        <div class="field" data-custom><label for="t-to">To</label><input class="input" type="date" id="t-to"></div>
        <div class="field"><label for="t-cat">Category</label><select class="input" id="t-cat"><option value="">All categories</option>${categories.map((c) => html`<option value="${c.id}">${c.name}</option>`)}</select></div>
        <div class="field"><label for="t-type">Type</label><select class="input" id="t-type"><option value="">Income and expense</option><option value="expense">Expenses</option><option value="income">Income</option></select></div>
        <div class="field"><label for="t-q">Search notes</label><input class="input" id="t-q" type="search" placeholder="e.g. lunch"></div>
        <div class="field"><label for="t-sort">Sort by</label><select class="input" id="t-sort"><option value="date:desc">Newest first</option><option value="date:asc">Oldest first</option><option value="amount:desc">Amount: high to low</option><option value="amount:asc">Amount: low to high</option><option value="category:asc">Category A-Z</option></select></div>
      </div>
      <div id="summary" class="muted small" style="margin-bottom:10px"></div>
      <div id="list"><div class="skeleton"></div></div>
    </div>`.toString();

  const apply = () => {
    $$('#periods .chip', view).forEach((c) => c.classList.toggle('on', c.dataset.p === f.period));
    $$('[data-custom]', view).forEach((e) => { e.style.display = f.period === 'custom' ? '' : 'none'; });
    if (f.period !== 'custom') Object.assign(f, periodRange(f.period));
    else { f.from = $('#t-from', view).value; f.to = $('#t-to', view).value; }
  };
  const query = () => ({ from: f.from, to: f.to, categoryId: f.categoryId, type: f.type, q: f.q, sort: f.sort, order: f.order });

  async function load() {
    apply();
    if (f.from && f.to && f.from > f.to) { toast('The start date must be before the end date.', 'error'); return; }
    try { rows = (await api('/transactions' + qs(query()))).transactions; }
    catch (e) { toast(e.message, 'error'); return; }
    page = 1; draw();
  }

  function draw() {
    const inc = rows.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0);
    const exp = rows.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
    $('#summary', view).textContent = `${rows.length} transaction${rows.length === 1 ? '' : 's'} - income ${inr(inc)} - spent ${inr(exp)}`;
    const box = $('#list', view);
    if (!rows.length) {
      box.innerHTML = emptyState('No transactions found', 'Try a different period or filter, or add a new transaction.', html`<button class="btn primary" id="e-add">Add transaction</button>`).toString();
      $('#e-add', box).addEventListener('click', () => openTransactionForm({ onSaved: load })); return;
    }
    const pages = Math.ceil(rows.length / PAGE); page = Math.min(page, pages);
    const slice = rows.slice((page - 1) * PAGE, page * PAGE);
    const arrow = (k) => (f.sort === k ? (f.order === 'asc' ? ' \u25B2' : ' \u25BC') : '');
    box.innerHTML = html`<div class="table-wrap"><table class="table"><thead><tr>
        <th><button data-s="date">Date${arrow('date')}</button></th><th><button data-s="category">Category${arrow('category')}</button></th><th class="hide-sm">Note</th>
        <th class="right"><button data-s="amount">Amount${arrow('amount')}</button></th><th><span class="sr-only">Actions</span></th></tr></thead>
      <tbody>${slice.map((t) => html`<tr><td>${fmtDate(t.date)}</td><td>${t.categoryName} ${t.type === 'income' ? html`<span class="badge income">Income</span>` : ''}</td>
        <td class="note hide-sm" title="${t.note}">${t.note || '-'}</td>
        <td class="amt ${t.type}">${t.type === 'income' ? '+' : '-'} ${inr(t.amount)}</td>
        <td style="white-space:nowrap;text-align:right"><button class="icon-btn" data-edit="${t.id}" aria-label="Edit transaction">${icon('edit', 18)}</button>
          <button class="icon-btn del" data-del="${t.id}" aria-label="Delete transaction">${icon('trash', 18)}</button></td></tr>`)}</tbody></table></div>
      <div class="pager"><span class="muted small">Page ${page} of ${pages}</span><div class="actions">
        <button class="btn ghost sm" id="prev" ${page === 1 ? 'disabled' : ''}>Previous</button><button class="btn ghost sm" id="next" ${page === pages ? 'disabled' : ''}>Next</button></div></div>`.toString();
    $$('[data-s]', box).forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.s; f.order = f.sort === k && f.order === 'desc' ? 'asc' : 'desc'; f.sort = k; syncSort(); load();
    }));
    $$('[data-edit]', box).forEach((b) => b.addEventListener('click', () => openTransactionForm({ tx: rows.find((r) => r.id === Number(b.dataset.edit)), onSaved: load })));
    $$('[data-del]', box).forEach((b) => b.addEventListener('click', async () => {
      const t = rows.find((r) => r.id === Number(b.dataset.del));
      if (!(await confirmDialog({ title: 'Delete this transaction?', message: `${t.categoryName} - ${inr(t.amount)} on ${fmtDate(t.date)} will be permanently removed.` }))) return;
      try { await api(`/transactions/${t.id}`, { method: 'DELETE' }); toast('Transaction deleted.'); load(); } catch (e) { toast(e.message, 'error'); }
    }));
    $('#prev', box)?.addEventListener('click', () => { page--; draw(); });
    $('#next', box)?.addEventListener('click', () => { page++; draw(); });
  }
  const syncSort = () => { $('#t-sort', view).value = `${f.sort}:${f.order}`; };

  $$('#periods .chip', view).forEach((c) => c.addEventListener('click', () => { f.period = c.dataset.p; if (f.period === 'custom' && !$('#t-from', view).value) { $('#t-from', view).value = todayISO().slice(0, 8) + '01'; $('#t-to', view).value = todayISO(); } load(); }));
  ['#t-from', '#t-to'].forEach((s) => $(s, view).addEventListener('change', load));
  $('#t-cat', view).value = f.categoryId;
  $('#t-cat', view).addEventListener('change', (e) => { f.categoryId = e.target.value; load(); });
  $('#t-type', view).addEventListener('change', (e) => { f.type = e.target.value; load(); });
  $('#t-sort', view).addEventListener('change', (e) => { [f.sort, f.order] = e.target.value.split(':'); load(); });
  let timer; $('#t-q', view).addEventListener('input', (e) => { clearTimeout(timer); timer = setTimeout(() => { f.q = e.target.value.trim(); load(); }, 250); });
  $('#add', view).addEventListener('click', () => openTransactionForm({ onSaved: load }));
  const exporter = (kind) => async () => { try { await download(`/export/${kind}` + qs(query())); toast(`${kind.toUpperCase()} downloaded.`); } catch (e) { toast(e.message, 'error'); } };
  $('#exp-csv', view).addEventListener('click', exporter('csv'));
  $('#exp-pdf', view).addEventListener('click', exporter('pdf'));
  syncSort(); load();
}
