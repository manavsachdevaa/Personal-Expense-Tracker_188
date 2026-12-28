'use strict';
const txModel = require('../models/transactionModel');
const { budgetStatus, r2 } = require('../services/budgetService');
const { monthRange } = require('../utils/dates');

module.exports = {
  async get(ctx) {
    const uid = ctx.user.id;
    const { from, to } = monthRange();
    const status = budgetStatus(uid);
    const totals = txModel.sumByType(uid, from, to);
    const top = txModel.sumByCategory(uid, from, to, 'expense')[0] || null;
    const overall = status.items.find((i) => i.categoryId == null) || null;
    return {
      month: status.month,
      totalSpent: r2(totals.expense),
      totalIncome: r2(totals.income),
      net: r2(totals.income - totals.expense),
      overall,
      remaining: overall ? overall.remaining : null,
      topCategory: top ? { name: top.name, total: r2(top.total) } : null,
      recent: txModel.list(uid, { limit: 6 }),
      budgets: status.items,
      alerts: status.alerts,
    };
  },
};
