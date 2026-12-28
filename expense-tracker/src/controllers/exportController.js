'use strict';
const txModel = require('../models/transactionModel');
const categoryModel = require('../models/categoryModel');
const { parseFilters } = require('./transactionController');
const { toCsv } = require('../utils/csv');
const { Pdf } = require('../utils/pdf');
const { r2 } = require('../services/budgetService');
const { toISO } = require('../utils/dates');

const money = (n) => 'Rs. ' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

module.exports = {
  /** REQ 4.6-1 */
  async csv(ctx) {
    const rows = txModel.list(ctx.user.id, parseFilters(ctx.query));
    const data = toCsv([['Date', 'Type', 'Category', 'Amount (INR)', 'Note'],
      ...rows.map((t) => [t.date, t.type, t.categoryName, t.amount.toFixed(2), t.note])]);
    return { raw: true, type: 'text/csv; charset=utf-8', filename: `transactions-${toISO(new Date())}.csv`, data };
  },

  /** REQ 4.6-2 */
  async pdf(ctx) {
    const f = parseFilters(ctx.query);
    const rows = txModel.list(ctx.user.id, { ...f, sort: 'date', order: 'desc' });
    const income = rows.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0);
    const expense = rows.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
    const byCat = {};
    rows.filter((t) => t.type === 'expense').forEach((t) => { byCat[t.categoryName] = (byCat[t.categoryName] || 0) + t.amount; });
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);

    const filters = [];
    if (f.categoryId) filters.push('Category: ' + (categoryModel.find(ctx.user.id, f.categoryId)?.name || '-'));
    if (f.type) filters.push('Type: ' + f.type);
    if (f.q) filters.push('Search: ' + f.q);

    const pdf = new Pdf();
    pdf.rect(0, 770, 595, 72, [14, 94, 86]);
    pdf.text(40, 810, 'Kharcha - Expense Report', { size: 20, bold: true, color: [255, 255, 255] });
    pdf.text(40, 788, `${ctx.user.name}  |  Generated ${toISO(new Date())}`, { size: 9, color: [220, 235, 232] });
    pdf.text(40, 750, `Period: ${f.from || 'beginning'}  to  ${f.to || 'today'}`, { size: 10 });
    if (filters.length) pdf.text(40, 736, filters.join('   '), { size: 9, color: [90, 100, 110] });

    [['Total income', income, [27, 138, 90]], ['Total expense', expense, [198, 64, 46]], ['Net savings', income - expense, [14, 94, 86]]]
      .forEach(([label, val, col], i) => {
        const x = 40 + i * 177;
        pdf.rect(x, 668, 165, 52, [243, 246, 245]);
        pdf.text(x + 10, 702, label, { size: 9, color: [90, 100, 110] });
        pdf.text(x + 10, 679, money(r2(val)), { size: 13, bold: true, color: col });
      });

    let y = 638;
    pdf.text(40, y, 'Spending by category', { size: 12, bold: true });
    y -= 20;
    if (!cats.length) { pdf.text(40, y, 'No expenses in this selection.', { size: 9, color: [90, 100, 110] }); y -= 16; }
    cats.slice(0, 10).forEach(([name, total]) => {
      const pct = expense ? total / expense : 0;
      pdf.text(40, y, name.slice(0, 22), { size: 9 });
      pdf.rect(150, y - 2, Math.max(2, 260 * pct), 9, [14, 94, 86]);
      pdf.text(420, y, `${money(r2(total))}  (${(pct * 100).toFixed(1)}%)`, { size: 9 });
      y -= 16;
    });

    y -= 14;
    const header = () => {
      pdf.rect(40, y - 4, 515, 16, [14, 94, 86]);
      [['Date', 46], ['Type', 112], ['Category', 160], ['Note', 250], ['Amount', 510]].forEach(([t, x]) =>
        t === 'Amount' ? pdf.textRight(550, y, t, { size: 9, bold: true, color: [255, 255, 255] }) : pdf.text(x, y, t, { size: 9, bold: true, color: [255, 255, 255] }));
      y -= 18;
    };
    pdf.text(40, y, `Transactions (${rows.length})`, { size: 12, bold: true });
    y -= 20;
    header();
    rows.forEach((t, i) => {
      if (y < 50) { pdf.newPage(); y = 800; header(); }
      if (i % 2) pdf.rect(40, y - 4, 515, 14, [248, 250, 250]);
      pdf.text(46, y, t.date, { size: 8.5 });
      pdf.text(112, y, t.type, { size: 8.5 });
      pdf.text(160, y, t.categoryName.slice(0, 18), { size: 8.5 });
      pdf.text(250, y, t.note.slice(0, 40), { size: 8.5, color: [90, 100, 110] });
      pdf.textRight(550, y, (t.type === 'income' ? '+ ' : '- ') + money(t.amount), { size: 8.5, color: t.type === 'income' ? [27, 138, 90] : [30, 40, 50] });
      y -= 14;
    });
    return { raw: true, type: 'application/pdf', filename: `report-${toISO(new Date())}.pdf`, data: pdf.build() };
  },
};
