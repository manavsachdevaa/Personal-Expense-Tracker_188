'use strict';
const { db } = require('../db/database');

const SELECT = `SELECT t.id, t.type, t.amount, t.date, t.note, t.category_id AS categoryId, c.name AS categoryName
                FROM transactions t JOIN categories c ON c.id = t.category_id`;

function list(userId, f = {}) {
  const where = ['t.user_id = ?'];
  const p = [userId];
  if (f.from) { where.push('t.date >= ?'); p.push(f.from); }
  if (f.to) { where.push('t.date <= ?'); p.push(f.to); }
  if (f.categoryId) { where.push('t.category_id = ?'); p.push(f.categoryId); }
  if (f.type) { where.push('t.type = ?'); p.push(f.type); }
  if (f.q) { where.push("t.note LIKE ? ESCAPE '\\'"); p.push('%' + String(f.q).replace(/[\\%_]/g, '\\$&') + '%'); }
  const col = { date: 't.date', amount: 't.amount', category: 'c.name' }[f.sort] || 't.date';
  const dir = f.order === 'asc' ? 'ASC' : 'DESC';
  return db.prepare(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY ${col} ${dir}, t.id ${dir} LIMIT ?`).all(...p, f.limit || 5000);
}
const find = (userId, id) => db.prepare(`${SELECT} WHERE t.user_id = ? AND t.id = ?`).get(userId, id) || null;
const create = (userId, v) => Number(db.prepare(
  'INSERT INTO transactions (user_id, category_id, type, amount, date, note) VALUES (?, ?, ?, ?, ?, ?)')
  .run(userId, v.categoryId, v.type, v.amount, v.date, v.note).lastInsertRowid);
const update = (userId, id, v) => db.prepare(
  "UPDATE transactions SET category_id = ?, type = ?, amount = ?, date = ?, note = ?, updated_at = datetime('now') WHERE user_id = ? AND id = ?")
  .run(v.categoryId, v.type, v.amount, v.date, v.note, userId, id);
const remove = (userId, id) => db.prepare('DELETE FROM transactions WHERE user_id = ? AND id = ?').run(userId, id);
const reassign = (userId, fromCat, toCat) =>
  db.prepare('UPDATE transactions SET category_id = ? WHERE user_id = ? AND category_id = ?').run(toCat, userId, fromCat);

const sumByType = (userId, from, to) => {
  const rows = db.prepare('SELECT type, SUM(amount) AS total FROM transactions WHERE user_id = ? AND date >= ? AND date <= ? GROUP BY type').all(userId, from, to);
  const out = { income: 0, expense: 0 };
  rows.forEach((r) => { out[r.type] = r.total; });
  return out;
};
const sumByCategory = (userId, from, to, type = 'expense') => db.prepare(`
  SELECT c.id AS categoryId, c.name AS name, SUM(t.amount) AS total
  FROM transactions t JOIN categories c ON c.id = t.category_id
  WHERE t.user_id = ? AND t.type = ? AND t.date >= ? AND t.date <= ?
  GROUP BY c.id ORDER BY total DESC`).all(userId, type, from, to);
const sumByMonth = (userId, from, to) => db.prepare(`
  SELECT substr(date, 1, 7) AS month,
         SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense,
         SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income
  FROM transactions WHERE user_id = ? AND date >= ? AND date <= ?
  GROUP BY month ORDER BY month`).all(userId, from, to);

module.exports = { list, find, create, update, remove, reassign, sumByType, sumByCategory, sumByMonth };
