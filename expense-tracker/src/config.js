'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');

// Tiny .env loader (keeps the project free of npm dependencies)
try {
  fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/).forEach((line) => {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch { /* no .env file - fine */ }

const DB_FILE = process.env.DB_FILE || path.join(ROOT, 'data', 'expense-tracker.db');

function loadSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (DB_FILE === ':memory:') return crypto.randomBytes(32).toString('hex');
  const file = path.join(path.dirname(DB_FILE), '.jwt-secret');
  try { return fs.readFileSync(file, 'utf8').trim(); } catch { /* create below */ }
  const secret = crypto.randomBytes(32).toString('hex');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, secret, { mode: 0o600 });
  return secret;
}

module.exports = {
  ROOT,
  PUBLIC_DIR: path.join(ROOT, 'public'),
  PORT: process.env.PORT !== undefined ? Number(process.env.PORT) : 3000,
  DB_FILE,
  JWT_SECRET: loadSecret(),
  TOKEN_TTL_SECONDS: 12 * 60 * 60,
  // Business rule for the Login module (also used as boundaries in Practical 12 BVA)
  PASSWORD: { MIN: 6, MAX: 16 },
  // SRS 4.3.2 - default categories created for each new user
  DEFAULT_CATEGORIES: ['Food', 'Travel', 'Bills', 'Shopping', 'Health', 'Education', 'Other'],
  MAX_BODY_BYTES: 100 * 1024,
};
