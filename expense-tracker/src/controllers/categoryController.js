'use strict';
const { HttpError } = require('../utils/errors');
const { sanitizeText } = require('../utils/validators');
const categoryModel = require('../models/categoryModel');
const txModel = require('../models/transactionModel');
const { transaction } = require('../db/database');

function cleanName(body) {
  const name = sanitizeText((body || {}).name, 30);
  if (name.length < 2) throw new HttpError(400, 'Category name must be 2-30 characters.', { name: 'Category name must be 2-30 characters.' });
  return name;
}
const duplicate = () => new HttpError(409, 'You already have a category with this name.', { name: 'This category already exists.' }); // REQ 4.3-4

module.exports = {
  async list(ctx) { return { categories: categoryModel.list(ctx.user.id) }; },
  async create(ctx) {
    const name = cleanName(ctx.body);
    if (categoryModel.findByName(ctx.user.id, name)) throw duplicate();
    const id = categoryModel.create(ctx.user.id, name);
    ctx.status = 201;
    return { category: categoryModel.find(ctx.user.id, id) };
  },
  async rename(ctx) {
    const cat = categoryModel.find(ctx.user.id, Number(ctx.params.id));
    if (!cat) throw new HttpError(404, 'Category not found.');
    if (cat.isDefault) throw new HttpError(403, 'Default categories cannot be renamed.');   // Business rule 5.5
    const name = cleanName(ctx.body);
    const other = categoryModel.findByName(ctx.user.id, name);
    if (other && other.id !== cat.id) throw duplicate();
    categoryModel.rename(ctx.user.id, cat.id, name);
    return { category: categoryModel.find(ctx.user.id, cat.id) };
  },
  async remove(ctx) {
    const cat = categoryModel.find(ctx.user.id, Number(ctx.params.id));
    if (!cat) throw new HttpError(404, 'Category not found.');
    if (cat.isDefault) throw new HttpError(403, 'Default categories cannot be deleted.');
    const fallback = categoryModel.findByName(ctx.user.id, 'Other');
    const moved = transaction(() => {   // REQ 4.3-3: never orphan transactions
      const n = txModel.reassign(ctx.user.id, cat.id, fallback.id).changes;
      categoryModel.remove(ctx.user.id, cat.id);
      return n;
    });
    return { ok: true, reassigned: moved };
  },
};
