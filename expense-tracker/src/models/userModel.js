'use strict';
const { db } = require('../db/database');
const findByEmail = (email) => db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).trim()) || null;
const findById = (id) => db.prepare('SELECT * FROM users WHERE id = ?').get(id) || null;
const create = ({ name, email, hash }) =>
  Number(db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)').run(name, email, hash).lastInsertRowid);
const updateName = (id, name) => db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, id);
const updatePassword = (id, hash) => db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, id);
module.exports = { findByEmail, findById, create, updateName, updatePassword };
