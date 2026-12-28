import { api } from '../api.js';
import { html, $, $$, icon, toast, confirmDialog, openModal, showFieldErrors } from '../ui.js';

export default async function categories(view, ctx) {
  const { categories: cats } = await api('/categories');
  view.innerHTML = html`
    <div class="page-head"><div><h1>Categories</h1><p>Group your spending. Default categories are fixed so reports stay consistent.</p></div></div>
    <div class="grid g-main">
      <section class="card"><div class="card-head"><h2>Your categories</h2><span class="muted small">${cats.length} total</span></div>
        ${cats.map((c) => html`<div class="cat-row"><span class="tx-dot">${c.name[0]}</span>
          <span class="name">${c.name}</span><span class="muted small">${c.txCount} transaction${c.txCount === 1 ? '' : 's'}</span>
          ${c.isDefault ? html`<span class="badge default">${icon('lock', 13)}Default</span>`
            : html`<button class="icon-btn" data-rename="${c.id}" aria-label="Rename ${c.name}">${icon('edit', 18)}</button><button class="icon-btn del" data-del="${c.id}" aria-label="Delete ${c.name}">${icon('trash', 18)}</button>`}</div>`)}
      </section>
      <section class="card"><div class="card-head"><h2>Add a category</h2></div>
        <form id="add-cat" novalidate><div class="field"><label for="c-name">Category name</label>
          <input class="input" id="c-name" name="name" maxlength="30" placeholder="e.g. Gym, Pocket money"><span class="err" data-err="name"></span></div>
          <button class="btn primary" type="submit">${icon('plus', 18)}Add category</button></form>
        <p class="muted small" style="margin-top:14px">If you delete a custom category, its transactions move to <b>Other</b> so nothing is lost.</p>
      </section></div>`.toString();

  $('#add-cat', view).addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try { await api('/categories', { method: 'POST', body: { name: form.name.value } }); toast('Category added.'); ctx.refresh(); }
    catch (err) { showFieldErrors(form, err.details || { name: err.message }); }
  });
  $$('[data-rename]', view).forEach((b) => b.addEventListener('click', () => {
    const c = cats.find((x) => x.id === Number(b.dataset.rename));
    openModal({ title: 'Rename category', body: html`<form novalidate><div class="field"><label for="rn">Category name</label><input class="input" id="rn" name="name" maxlength="30" value="${c.name}" autofocus><span class="err" data-err="name"></span></div>
      <div class="modal-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit">Save</button></div></form>`,
      onMount(m, close) { $('form', m).addEventListener('submit', async (ev) => { ev.preventDefault();
        try { await api(`/categories/${c.id}`, { method: 'PUT', body: { name: ev.target.name.value } }); close(); toast('Category renamed.'); ctx.refresh(); }
        catch (err) { showFieldErrors(ev.target, err.details || { name: err.message }); } }); } });
  }));
  $$('[data-del]', view).forEach((b) => b.addEventListener('click', async () => {
    const c = cats.find((x) => x.id === Number(b.dataset.del));
    const msg = c.txCount ? `${c.txCount} transaction${c.txCount === 1 ? '' : 's'} will be moved to "Other". Any budget set for ${c.name} will be removed.` : `Any budget set for ${c.name} will be removed.`;
    if (!(await confirmDialog({ title: `Delete "${c.name}"?`, message: msg }))) return;
    try { const r = await api(`/categories/${c.id}`, { method: 'DELETE' }); toast(r.reassigned ? `Category deleted. ${r.reassigned} moved to Other.` : 'Category deleted.'); ctx.refresh(); }
    catch (err) { toast(err.message, 'error'); }
  }));
}
