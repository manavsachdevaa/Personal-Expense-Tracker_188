'use strict';
const { db } = require('../db/database');
const list = (userId) => db.prepare(`
  SELECT b.id, b.category_id AS categoryId, COALESCE(c.name, 'Overall') AS categoryName, b.amount
  FROM budgets b LEFT JOIN categories c ON c.id = b.category_id
  WHERE b.user_id = ? ORDER BY b.category_id IS NOT NULL, c.name`).all(userId);
const upsert = (userId, categoryId, amount) => {
  const existing = db.prepare('SELECT id FROM budgets WHERE user_id = ? AND COALESCE(category_id, 0) = COALESCE(?, 0)').get(userId, categoryId);
  if (existing) db.prepare('UPDATE budgets SET amount = ? WHERE id = ?').run(amount, existing.id);
  else db.prepare('INSERT INTO budgets (user_id, category_id, amount) VALUES (?, ?, ?)').run(userId, categoryId, amount);
};
const remove = (userId, id) => db.prepare('DELETE FROM budgets WHERE user_id = ? AND id = ?').run(userId, id);
module.exports = { list, upsert, remove };
