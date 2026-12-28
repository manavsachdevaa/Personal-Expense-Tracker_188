'use strict';
// REQ 4.4-3..6: budgets are checked against the CURRENT calendar month, so they reset automatically.
const budgetModel = require('../models/budgetModel');
const txModel = require('../models/transactionModel');
const { monthRange } = require('../utils/dates');

const r2 = (n) => Math.round(n * 100) / 100;

function budgetStatus(userId, now = new Date()) {
  const { from, to } = monthRange(now);
  const byCat = new Map(txModel.sumByCategory(userId, from, to, 'expense').map((r) => [r.categoryId, r.total]));
  const totalSpent = [...byCat.values()].reduce((a, b) => a + b, 0);
  const items = budgetModel.list(userId).map((b) => {
    const spent = b.categoryId == null ? totalSpent : byCat.get(b.categoryId) || 0;
    const ratio = spent / b.amount;
    return {
      id: b.id, categoryId: b.categoryId, categoryName: b.categoryName,
      limit: b.amount, spent: r2(spent), remaining: r2(b.amount - spent),
      percent: Math.round(ratio * 1000) / 10,
      status: ratio > 1 ? 'exceeded' : ratio >= 0.8 ? 'warning' : 'ok',   // REQ 4.4-4 / 4.4-5
    };
  });
  const alerts = items.filter((i) => i.status !== 'ok').sort((a, b) => b.percent - a.percent);
  return { month: from.slice(0, 7), from, to, totalSpent: r2(totalSpent), items, alerts };
}

module.exports = { budgetStatus, r2 };
