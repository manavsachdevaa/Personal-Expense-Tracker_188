'use strict';
// =====================  LOGIN MODULE  (SRS 4.1)  =====================
// Practicals 11-13 test this module: register, checkCredentials, loginUser, logout.
const { HttpError } = require('../utils/errors');
const { hashPassword, verifyPassword } = require('../utils/password');
const { generateToken } = require('../utils/jwt');
const { validateEmail, validatePassword, validateName, sanitizeText } = require('../utils/validators');
const { transaction } = require('../db/database');
const userModel = require('../models/userModel');
const categoryModel = require('../models/categoryModel');
const tokenModel = require('../models/tokenModel');

const GENERIC_LOGIN_ERROR = 'Invalid email or password.'; // REQ 4.1-5: never reveal which one was wrong
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });

let dummyHash; // used so unknown e-mails take the same time as wrong passwords
const getDummyHash = async () => (dummyHash ||= await hashPassword('not-a-real-password-1'));

/** REQ 4.1-1..3: create account, default categories, hashed password. */
async function register({ name, email, password, confirmPassword }) {
  const errors = {};
  if (!validateName(name)) errors.name = 'Enter your name (2-50 characters).';
  if (!validateEmail(email)) errors.email = 'Enter a valid email address.';
  const pw = validatePassword(password);
  if (!pw.valid) errors.password = pw.message;
  if (confirmPassword !== undefined && confirmPassword !== password) errors.confirmPassword = 'Passwords do not match.';
  if (Object.keys(errors).length) throw new HttpError(400, 'Please correct the highlighted fields.', errors);

  const cleanEmail = email.trim().toLowerCase();
  const conflict = () => new HttpError(409, 'An account with this email already exists.', { email: 'This email is already registered.' });
  if (userModel.findByEmail(cleanEmail)) throw conflict();

  const hash = await hashPassword(password);
  try {
    const user = transaction(() => {
      const id = userModel.create({ name: sanitizeText(name, 50), email: cleanEmail, hash });
      categoryModel.seedDefaults(id);
      return userModel.findById(id);
    });
    return publicUser(user);
  } catch (err) {
    if (/UNIQUE/i.test(String(err.message))) throw conflict();
    throw err;
  }
}

/** Returns the user row when email + password match, otherwise null. */
async function verifyCredentials(email, password) {
  const user = validateEmail(email) ? userModel.findByEmail(email) : null;
  const ok = await verifyPassword(String(password ?? ''), user ? user.password_hash : await getDummyHash());
  return ok && user ? user : null;
}

/** True/False check used by the unit tests (Practical 11). */
async function checkCredentials(email, password) {
  return (await verifyCredentials(email, password)) !== null;
}

/**
 * REQ 4.1-4: authenticate and issue a JWT.
 * Three branches (white-box testing, Practical 11):
 *   1. missing / malformed input -> 'Invalid Input'
 *   2. credentials match         -> 'Login Successful'
 *   3. otherwise                 -> 'Access Denied'
 */
async function loginUser(email, password) {
  if (!email || !password || !validateEmail(email)) {
    return { status: 'Invalid Input' };                                  // branch 1
  }
  const user = await verifyCredentials(email, password);
  if (user) {
    return { status: 'Login Successful', user: publicUser(user), token: generateToken({ sub: user.id }) }; // branch 2
  }
  return { status: 'Access Denied' };                                    // branch 3
}

/** HTTP-facing wrapper used by the controller. */
async function login(body) {
  const { email, password } = body || {};
  const result = await loginUser(email, password);
  if (result.status === 'Invalid Input') {
    throw new HttpError(400, 'Enter a valid email address and your password.', {
      ...(validateEmail(email) ? {} : { email: email ? 'Enter a valid email address.' : 'Email is required.' }),
      ...(password ? {} : { password: 'Password is required.' }),
    });
  }
  if (result.status === 'Access Denied') throw new HttpError(401, GENERIC_LOGIN_ERROR);
  return { token: result.token, user: result.user };
}

/** REQ 4.1-6: invalidate the current token. */
function logout(tokenPayload) {
  tokenModel.revoke(tokenPayload.jti, tokenPayload.exp);
  return { ok: true };
}

async function changePassword(userId, currentPassword, newPassword) {
  const user = userModel.findById(userId);
  if (!(await verifyPassword(String(currentPassword ?? ''), user.password_hash))) {
    throw new HttpError(400, 'Current password is incorrect.', { currentPassword: 'Current password is incorrect.' });
  }
  const pw = validatePassword(newPassword);
  if (!pw.valid) throw new HttpError(400, pw.message, { newPassword: pw.message });
  userModel.updatePassword(userId, await hashPassword(newPassword));
  return { ok: true };
}

module.exports = { register, verifyCredentials, checkCredentials, loginUser, login, logout, changePassword, publicUser };
