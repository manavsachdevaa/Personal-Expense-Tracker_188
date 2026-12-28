import { api, qs, download } from '../api.js';
import { html, $, $$, icon, inr, toast, emptyState, toISO, todayISO } from '../ui.js';
import { donut, trend } from '../charts.js';

export default async function reports(view) {
  const now = new Date();
  const presets = {
    month: ['This month', toISO(new Date(now.getFullYear(), now.getMonth(), 1)), todayISO()],
    m3: ['Last 3 months', toISO(new Date(now.getFullYear(), now.getMonth() - 2, 1)), todayISO()],
    m6: ['Last 6 months', toISO(new Date(now.getFullYear(), now.getMonth() - 5, 1)), todayISO()],
    year: ['This year', `${now.getFullYear()}-01-01`, todayISO()],
  };
  let preset = 'm6', mode = 'bar', data = null;

  view.innerHTML = html`
    <div class="page-head"><div><h1>Reports</h1><p>See the shape of your spending over any period.</p></div>
      <div class="actions"><button class="btn ghost" id="r-csv">${icon('download', 18)}CSV</button><button class="btn ghost" id="r-pdf">${icon('download', 18)}PDF report</button></div></div>
    <div class="card" style="margin-bottom:18px"><div class="chips" id="presets" style="margin-bottom:14px">
        ${Object.entries(presets).map(([k, v]) => html`<button class="chip" data-k="${k}">${v[0]}</button>`)}<button class="chip" data-k="custom">Custom</button></div>
      <div class="row" style="max-width:440px"><div class="field" style="margin:0"><label for="r-from">From</label><input class="input" type="date" id="r-from"></div>
        <div class="field" style="margin:0"><label for="r-to">To</label><input class="input" type="date" id="r-to"></div></div></div>
    <div id="out"><div class="skeleton"></div></div>`.toString();

  const range = () => ({ from: $('#r-from', view).value, to: $('#r-to', view).value });
  const setPreset = (k) => { preset = k; if (k !== 'custom') { $('#r-from', view).value = presets[k][1]; $('#r-to', view).value = presets[k][2]; } $$('#presets .chip', view).forEach((c) => c.classList.toggle('on', c.dataset.k === k)); };

  async function load() {
    const r = range();
    if (!r.from || !r.to) return;
    if (r.from > r.to) { toast('The start date must be before the end date.', 'error'); return; }
    try { data = await api('/reports/summary' + qs(r)); } catch (e) { toast(e.message, 'error'); return; }
    const out = $('#out', view);
    out.innerHTML = html`
      <div class="grid g3" style="margin-bottom:18px">
        <div class="card stat good"><div class="k">Total income</div><div class="v">${inr(data.totalIncome)}</div></div>
        <div class="card stat"><div class="k">Total expense</div><div class="v">${inr(data.totalExpense)}</div></div>
        <div class="card stat ${data.netSavings < 0 ? 'bad' : 'good'}"><div class="k">Net savings</div><div class="v">${data.netSavings < 0 ? '-' : ''}${inr(Math.abs(data.netSavings))}</div></div></div>
      <div class="grid g2" style="grid-template-columns:1fr 1.15fr">
        <section class="card"><div class="card-head"><h2>Spending by category</h2></div>
          <div id="pie">${data.byCategory.length ? '' : emptyState('No expenses in this period', 'Choose a wider date range or add some expenses.')}</div></section>
        <section class="card"><div class="card-head"><h2>Month-by-month trend</h2>
          <div class="chips"><button class="chip ${mode === 'bar' ? 'on' : ''}" data-m="bar">Bars</button><button class="chip ${mode === 'line' ? 'on' : ''}" data-m="line">Line</button></div></div>
          <div id="trend"></div></section></div>`.toString();
    if (data.byCategory.length) donut($('#pie', out), data.byCategory);
    const drawTrend = () => trend($('#trend', out), data.byMonth, mode);
    drawTrend();
    $$('[data-m]', out).forEach((b) => b.addEventListener('click', () => { mode = b.dataset.m; $$('[data-m]', out).forEach((x) => x.classList.toggle('on', x === b)); drawTrend(); }));
  }

  $$('#presets .chip', view).forEach((c) => c.addEventListener('click', () => { setPreset(c.dataset.k); load(); }));
  ['#r-from', '#r-to'].forEach((s) => $(s, view).addEventListener('change', () => { setPreset('custom'); load(); }));
  const exporter = (kind) => async () => { try { await download(`/export/${kind}` + qs(range())); toast(`${kind.toUpperCase()} downloaded.`); } catch (e) { toast(e.message, 'error'); } };
  $('#r-csv', view).addEventListener('click', exporter('csv'));
  $('#r-pdf', view).addEventListener('click', exporter('pdf'));
  setPreset(preset); load();
}
