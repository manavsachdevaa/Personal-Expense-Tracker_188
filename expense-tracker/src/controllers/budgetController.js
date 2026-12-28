'use strict';
const { HttpError } = require('../utils/errors');
const { validateAmount } = require('../utils/validators');
const categoryModel = require('../models/categoryModel');
const budgetModel = require('../models/budgetModel');
const { budgetStatus } = require('../services/budgetService');

module.exports = {
  async get(ctx) { return budgetStatus(ctx.user.id); },
  async set(ctx) {
    const { categoryId, amount } = ctx.body || {};
    if (!validateAmount(amount)) throw new HttpError(400, 'Enter a positive budget amount.', { amount: 'Enter a positive budget amount.' });
    let cid = null;
    if (categoryId !== null && categoryId !== undefined && categoryId !== '') {
      cid = Number(categoryId);
      if (!categoryModel.find(ctx.user.id, cid)) throw new HttpError(400, 'Choose a valid category.');
    }
    budgetModel.upsert(ctx.user.id, cid, Math.round(Number(amount) * 100) / 100);
    return budgetStatus(ctx.user.id);
  },
  async remove(ctx) { budgetModel.remove(ctx.user.id, Number(ctx.params.id)); return budgetStatus(ctx.user.id); },
};
