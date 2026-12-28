'use strict';
const { HttpError } = require('../utils/errors');
const { validateTransaction } = require('../utils/validators');
const { isValidDate } = require('../utils/dates');
const txModel = require('../models/transactionModel');
const categoryModel = require('../models/categoryModel');
const { budgetStatus } = require('../services/budgetService');

/** Shared by list + export so exports always match the filters on screen (REQ 4.6-3). */
function parseFilters(q) {
  const f = {};
  if (q.from) { if (!isValidDate(q.from)) throw new HttpError(400, 'Invalid start date.'); f.from = q.from; }
  if (q.to) { if (!isValidDate(q.to)) throw new HttpError(400, 'Invalid end date.'); f.to = q.to; }
  if (f.from && f.to && f.from > f.to) throw new HttpError(400, 'The start date must be before the end date.');
  if (q.categoryId) f.categoryId = Number(q.categoryId) || -1;
  if (q.type === 'income' || q.type === 'expense') f.type = q.type;
  if (q.q) f.q = String(q.q).slice(0, 100);
  f.sort = q.sort; f.order = q.order;
  return f;
}

function checkCategory(userId, id) {
  if (!categoryModel.find(userId, id)) throw new HttpError(400, 'Choose a valid category.', { categoryId: 'Choose a valid category.' });
}
function getOwned(userId, id) {
  const tx = txModel.find(userId, Number(id));
  if (!tx) throw new HttpError(404, 'Transaction not found.');   // also hides other users' records
  return tx;
}

module.exports = {
  parseFilters,
  async list(ctx) { return { transactions: txModel.list(ctx.user.id, parseFilters(ctx.query)) }; },
  async create(ctx) {
    const { errors, value } = validateTransaction(ctx.body);
    if (Object.keys(errors).length) throw new HttpError(400, 'Please correct the highlighted fields.', errors);
    checkCategory(ctx.user.id, value.categoryId);
    const id = txModel.create(ctx.user.id, value);
    ctx.status = 201;
    return { transaction: txModel.find(ctx.user.id, id), alerts: budgetStatus(ctx.user.id).alerts };
  },
  async update(ctx) {
    getOwned(ctx.user.id, ctx.params.id);
    const { errors, value } = validateTransaction(ctx.body);
    if (Object.keys(errors).length) throw new HttpError(400, 'Please correct the highlighted fields.', errors);
    checkCategory(ctx.user.id, value.categoryId);
    txModel.update(ctx.user.id, Number(ctx.params.id), value);
    return { transaction: txModel.find(ctx.user.id, Number(ctx.params.id)), alerts: budgetStatus(ctx.user.id).alerts };
  },
  async remove(ctx) {
    getOwned(ctx.user.id, ctx.params.id);
    txModel.remove(ctx.user.id, Number(ctx.params.id));
    return { ok: true };
  },
};
