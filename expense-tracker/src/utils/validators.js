'use strict';
const { PASSWORD } = require('../config');
const { isValidDate } = require('./dates');

/** Remove control characters and angle brackets (basic XSS hygiene; output is also escaped in the UI). */
function sanitizeText(value, max = 200) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max);
}

function validateEmail(email) {
  if (typeof email !== 'string') return false;
  const e = email.trim();
  return e.length > 0 && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
}

/** Password policy: 8-16 characters, at least one letter and one digit. */
function validatePassword(password) {
  if (typeof password !== 'string' || password === '') return { valid: false, message: 'Password is required.' };
  if (password.length < PASSWORD.MIN) return { valid: false, message: `Password must be at least ${PASSWORD.MIN} characters.` };
  if (password.length > PASSWORD.MAX) return { valid: false, message: `Password must be at most ${PASSWORD.MAX} characters.` };
  if (!/[A-Za-z]/.test(password)) return { valid: false, message: 'Password must contain at least one letter.' };
  if (!/\d/.test(password)) return { valid: false, message: 'Password must contain at least one number.' };
  return { valid: true, message: '' };
}

function validateName(name) {
  if (typeof name !== 'string') return false;
  const n = sanitizeText(name, 100);
  return n.length >= 2 && n.length <= 50;
}

/** REQ 4.2-2: amount must be a positive number (max 2 decimals). */
function validateAmount(amount) {
  const n = typeof amount === 'string' && amount.trim() !== '' ? Number(amount) : amount;
  if (typeof n !== 'number' || !Number.isFinite(n)) return false;
  if (n <= 0 || n > 1e9) return false;
  return Math.abs(Math.round(n * 100) - n * 100) < 1e-6;
}

/** Validates a transaction payload; returns { errors, value }. */
function validateTransaction(body) {
  const errors = {};
  const b = body || {};
  if (b.type !== 'income' && b.type !== 'expense') errors.type = 'Choose income or expense.';
  if (!validateAmount(b.amount)) errors.amount = 'Enter a positive amount (up to 2 decimals).';
  if (!b.date) errors.date = 'Date is required.';
  else if (!isValidDate(b.date)) errors.date = 'Enter a valid date.';
  const categoryId = Number(b.categoryId);
  if (!Number.isInteger(categoryId) || categoryId <= 0) errors.categoryId = 'Choose a category.';
  const note = sanitizeText(b.note, 200);
  return { errors, value: { type: b.type, amount: Math.round(Number(b.amount) * 100) / 100, date: b.date, categoryId, note } };
}

module.exports = { sanitizeText, validateEmail, validatePassword, validateName, validateAmount, validateTransaction };
