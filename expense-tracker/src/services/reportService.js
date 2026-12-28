'use strict';
const txModel = require('../models/transactionModel');
const { monthsBetween, toISO, isValidDate } = require('../utils/dates');
const { HttpError } = require('../utils/errors');
const { r2 } = require('./budgetService');

/** Default report range: the last 6 calendar months. */
function resolveRange(q) {
  const now = new Date();
  const from = q.from || toISO(new Date(now.getFullYear(), now.getMonth() - 5, 1));
  const to = q.to || toISO(now);
  if (!isValidDate(from) || !isValidDate(to)) throw new HttpError(400, 'Enter a valid date range.');
  if (from > to) throw new HttpError(400, 'The start date must be before the end date.');
  return { from, to };
}

function summary(userId, q) {
  const { from, to } = resolveRange(q);
  const totals = txModel.sumByType(userId, from, to);
  const cats = txModel.sumByCategory(userId, from, to, 'expense');
  const catTotal = cats.reduce((a, c) => a + c.total, 0);
  const monthly = new Map(txModel.sumByMonth(userId, from, to).map((m) => [m.month, m]));
  return {
    from, to,
    totalIncome: r2(totals.income),
    totalExpense: r2(totals.expense),
    netSavings: r2(totals.income - totals.expense),
    byCategory: cats.map((c) => ({ categoryId: c.categoryId, name: c.name, total: r2(c.total), percent: catTotal ? Math.round((c.total / catTotal) * 1000) / 10 : 0 })),
    byMonth: monthsBetween(from, to).map((m) => ({ month: m, expense: r2(monthly.get(m)?.expense || 0), income: r2(monthly.get(m)?.income || 0) })),
  };
}
module.exports = { summary, resolveRange };
