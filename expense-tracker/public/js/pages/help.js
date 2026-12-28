import { html, icon } from '../ui.js';

const FAQ = [
  ['How do I add my first expense?', html`<ol><li>Select <b>Add transaction</b> (the yellow button, or the + button on mobile).</li><li>Keep <b>Expense</b> selected, enter the amount, choose a category and date.</li><li>Add a note if you like, then select <b>Add transaction</b>.</li></ol>`],
  ['How do budgets and alerts work?', html`<p>Open <b>Budget</b> and set an overall monthly limit, a limit per category, or both. At <b>80%</b> you see a yellow warning; above <b>100%</b> a red over-budget alert appears on your dashboard. Budgets use the calendar month and reset automatically on the 1st.</p>`],
  ['Can I rename or delete the default categories?', html`<p>No. Food, Travel, Bills, Shopping, Health, Education and Other are fixed so reports stay consistent. Custom categories can be renamed or deleted; their transactions move to <b>Other</b>.</p>`],
  ['How do I find old transactions?', html`<p>Go to <b>Transactions</b>. Use the period buttons (today, this week, this month, all time, custom range), then narrow by category, type or a word in the note. Click column headings to sort.</p>`],
  ['What do the reports show?', html`<p><b>Reports</b> shows total income, total expense and net savings for the chosen dates, a pie chart of spending by category, and a bar or line chart month by month.</p>`],
  ['How do I export my data?', html`<p>Use <b>CSV</b> on Transactions or Reports to download rows, or <b>PDF report</b> for a summary. Exports follow the filters currently on screen.</p>`],
  ['I forgot my password', html`<p>Password reset by email is planned for a future version. For now, ask your project administrator to create a new account, or use Profile to change a password you know.</p>`],
];

export default async function help(view) {
  view.innerHTML = html`
    <div class="page-head"><div><h1>Help guide</h1><p>Quick answers for first-time users.</p></div></div>
    <div class="grid g-main" style="align-items:start">
      <section>${FAQ.map(([q, a], i) => html`<details class="faq" ${i === 0 ? 'open' : ''}><summary>${q}</summary><div class="body">${a}</div></details>`)}</section>
      <aside class="card"><div class="card-head"><h3>Tips</h3></div>
        <div class="checklist">
          <a href="#/transactions">${icon('list', 18)}Review all transactions</a><a href="#/budget">${icon('target', 18)}Set a monthly budget</a>
          <a href="#/categories">${icon('tag', 18)}Create a custom category</a><a href="#/reports">${icon('chart', 18)}Open your reports</a></div>
        <p class="muted small" style="margin-top:14px">Amounts are in Indian Rupees (&#8377;). Hover over chart segments and bars to see exact values.</p></aside>
    </div>`.toString();
}
