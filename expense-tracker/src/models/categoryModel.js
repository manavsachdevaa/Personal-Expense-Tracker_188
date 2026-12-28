'use strict';
const { db } = require('../db/database');
const { DEFAULT_CATEGORIES } = require('../config');

const seedDefaults = (userId) => {
  const stmt = db.prepare('INSERT INTO categories (user_id, name, is_default) VALUES (?, ?, 1)');
  DEFAULT_CATEGORIES.forEach((n) => stmt.run(userId, n));
};
const list = (userId) => db.prepare(`
  SELECT c.id, c.name, c.is_default AS isDefault,
         (SELECT COUNT(*) FROM transactions t WHERE t.category_id = c.id) AS txCount
  FROM categories c WHERE c.user_id = ? ORDER BY c.is_default DESC, c.id`).all(userId);
const find = (userId, id) => db.prepare('SELECT id, name, is_default AS isDefault FROM categories WHERE user_id = ? AND id = ?').get(userId, id) || null;
const findByName = (userId, name) => db.prepare('SELECT id, name FROM categories WHERE user_id = ? AND name = ?').get(userId, name) || null;
const create = (userId, name) => Number(db.prepare('INSERT INTO categories (user_id, name, is_default) VALUES (?, ?, 0)').run(userId, name).lastInsertRowid);
const rename = (userId, id, name) => db.prepare('UPDATE categories SET name = ? WHERE user_id = ? AND id = ?').run(name, userId, id);
const remove = (userId, id) => db.prepare('DELETE FROM categories WHERE user_id = ? AND id = ?').run(userId, id);
module.exports = { seedDefaults, list, find, findByName, create, rename, remove };
