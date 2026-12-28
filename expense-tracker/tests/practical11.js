'use strict';
// PRACTICAL 11 - Unit testing, integration testing and white-box testing of the LOGIN MODULE
const h = require('./harness');
const auth = require('../src/services/authService');
const { validateEmail, validatePassword } = require('../src/utils/validators');
const { hashPassword, verifyPassword } = require('../src/utils/password');
const { generateToken, verifyToken } = require('../src/utils/jwt');
const { db } = require('../src/db/database');

const VI = (ok) => (ok ? 'Valid' : 'Invalid');
const TF = (v) => (v ? 'True' : 'False');

async function run() {
  const api = await h.startServer();
  const PW = 'Admin@123';
  const seeded = h.uniqueEmail('unit');
  await auth.register({ name: 'Unit Tester', email: seeded, password: PW, confirmPassword: PW });
  const suites = [];

  // ---------------------------------------------------------------- 5. UNIT TESTING
  suites.push(await h.runSuite({
    title: 'Practical 11 - Unit testing (individual functions)',
    headers: ['Function', 'Input'],
    cases: [
      { id: 'UT01', a: 'validateEmail()', b: 'admin@kiet.edu', expected: 'Valid', run: () => VI(validateEmail('admin@kiet.edu')) },
      { id: 'UT02', a: 'validateEmail()', b: '(empty)', expected: 'Invalid', run: () => VI(validateEmail('')) },
      { id: 'UT03', a: 'validateEmail()', b: 'user@@mail', expected: 'Invalid', run: () => VI(validateEmail('user@@mail')) },
      { id: 'UT04', a: 'validatePassword()', b: 'abc', expected: 'Invalid', run: () => VI(validatePassword('abc').valid) },
      { id: 'UT05', a: 'validatePassword()', b: 'Admin@123', expected: 'Valid', run: () => VI(validatePassword('Admin@123').valid) },
      { id: 'UT06', a: 'validatePassword()', b: 'Password (no digit)', expected: 'Invalid', run: () => VI(validatePassword('Password').valid) },
      { id: 'UT07', a: 'hashPassword()', b: 'Admin@123', expected: 'Salted hash, not plain text', run: async () => {
        const a = await hashPassword(PW), b = await hashPassword(PW);
        return a.startsWith('scrypt$') && !a.includes(PW) && a !== b ? 'Salted hash, not plain text' : 'Weak hash'; } },
      { id: 'UT08', a: 'verifyPassword()', b: 'Correct password', expected: 'True', run: async () => TF(await verifyPassword(PW, await hashPassword(PW))) },
      { id: 'UT09', a: 'verifyPassword()', b: 'Wrong password', expected: 'False', run: async () => TF(await verifyPassword('Wrong@999', await hashPassword(PW))) },
      { id: 'UT10', a: 'checkCredentials()', b: 'Correct credentials', expected: 'True', run: async () => TF(await auth.checkCredentials(seeded, PW)) },
      { id: 'UT11', a: 'checkCredentials()', b: 'Incorrect credentials', expected: 'False', run: async () => TF(await auth.checkCredentials(seeded, 'Wrong@999')) },
      { id: 'UT12', a: 'verifyToken()', b: 'Genuine JWT', expected: 'Accepted', run: () => (verifyToken(generateToken({ sub: 1 })) ? 'Accepted' : 'Rejected') },
      { id: 'UT13', a: 'verifyToken()', b: 'Tampered JWT', expected: 'Rejected', run: () => (verifyToken(generateToken({ sub: 1 }) + 'x') ? 'Accepted' : 'Rejected') },
    ],
  }));

  // ---------------------------------------------------------------- 6. INTEGRATION TESTING
  const u = await h.newUser(api);
  const other = await h.newUser(api);
  suites.push(await h.runSuite({
    title: 'Practical 11 - Integration testing (connected modules)',
    headers: ['Components tested', 'Test scenario'],
    cases: [
      { id: 'IT01', a: 'Login + Database', b: 'Valid credentials', expected: 'Authentication successful', run: async () => {
        const r = await api.call('POST', '/api/auth/login', { email: u.email, password: u.password });
        return r.status === 200 && r.body.token ? 'Authentication successful' : `Failed (${r.status})`; } },
      { id: 'IT02', a: 'Login + Database', b: 'Incorrect credentials', expected: 'Access denied', run: async () => {
        const r = await api.call('POST', '/api/auth/login', { email: u.email, password: 'Wrong@999' });
        return r.status === 401 ? 'Access denied' : `Unexpected (${r.status})`; } },
      { id: 'IT03', a: 'Login + Dashboard', b: 'Successful login', expected: 'Dashboard opens', run: async () => {
        const l = await api.call('POST', '/api/auth/login', { email: u.email, password: u.password });
        const d = await api.call('GET', '/api/dashboard', undefined, l.body.token);
        return d.status === 200 && 'totalSpent' in d.body ? 'Dashboard opens' : `Failed (${d.status})`; } },
      { id: 'IT04', a: 'Login + Dashboard', b: 'Open dashboard without logging in', expected: 'Access denied', run: async () => {
        const d = await api.call('GET', '/api/dashboard'); return d.status === 401 ? 'Access denied' : `Unexpected (${d.status})`; } },
      { id: 'IT05', a: 'Register + Database', b: 'New user registered', expected: '7 default categories, password hashed', run: async () => {
        const e = h.uniqueEmail('reg');
        await api.call('POST', '/api/auth/register', { name: 'Reg User', email: e, password: PW, confirmPassword: PW });
        const row = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(e);
        const n = db.prepare('SELECT COUNT(*) AS n FROM categories WHERE user_id = ?').get(row.id).n;
        return n === 7 && row.password_hash !== PW && !row.password_hash.includes(PW) ? '7 default categories, password hashed' : `n=${n}`; } },
      { id: 'IT06', a: 'Register + Database', b: 'Duplicate email', expected: 'Rejected (409)', run: async () => {
        const r = await api.call('POST', '/api/auth/register', { name: 'Dup', email: u.email.toUpperCase(), password: PW, confirmPassword: PW });
        return r.status === 409 ? 'Rejected (409)' : `Unexpected (${r.status})`; } },
      { id: 'IT07', a: 'Login + Logout', b: 'Use token after logout', expected: 'Token rejected (401)', run: async () => {
        const l = await api.call('POST', '/api/auth/login', { email: u.email, password: u.password });
        await api.call('POST', '/api/auth/logout', {}, l.body.token);
        const r = await api.call('GET', '/api/dashboard', undefined, l.body.token);
        return r.status === 401 ? 'Token rejected (401)' : `Unexpected (${r.status})`; } },
      { id: 'IT08', a: 'Transactions + Budget', b: 'Expense takes spending to 85% of budget', expected: 'Warning alert', run: async () => {
        const cats = (await api.call('GET', '/api/categories', undefined, u.token)).body.categories;
        await api.call('PUT', '/api/budgets', { categoryId: null, amount: 1000 }, u.token);
        const r = await api.call('POST', '/api/transactions', { type: 'expense', amount: 850, date: h.todayISO(), categoryId: cats[0].id, note: 'it08' }, u.token);
        return r.body.alerts?.[0]?.status === 'warning' ? 'Warning alert' : JSON.stringify(r.body.alerts); } },
      { id: 'IT09', a: 'Transactions + Budget', b: 'Another expense takes spending past 100%', expected: 'Exceeded alert', run: async () => {
        const cats = (await api.call('GET', '/api/categories', undefined, u.token)).body.categories;
        const r = await api.call('POST', '/api/transactions', { type: 'expense', amount: 300, date: h.todayISO(), categoryId: cats[0].id, note: 'it09' }, u.token);
        return r.body.alerts?.[0]?.status === 'exceeded' ? 'Exceeded alert' : JSON.stringify(r.body.alerts); } },
      { id: 'IT10', a: 'Categories + Transactions', b: 'Delete custom category that has transactions', expected: 'Transactions moved to Other', run: async () => {
        const c = await api.call('POST', '/api/categories', { name: 'Gym' }, u.token);
        await api.call('POST', '/api/transactions', { type: 'expense', amount: 100, date: h.todayISO(), categoryId: c.body.category.id, note: 'it10' }, u.token);
        await api.call('DELETE', `/api/categories/${c.body.category.id}`, undefined, u.token);
        const t = (await api.call('GET', '/api/transactions?q=it10', undefined, u.token)).body.transactions[0];
        return t && t.categoryName === 'Other' ? 'Transactions moved to Other' : 'Not moved'; } },
      { id: 'IT11', a: 'Auth + Transactions', b: "User B opens User A's transaction", expected: 'Not found (404)', run: async () => {
        const mine = (await api.call('GET', '/api/transactions', undefined, u.token)).body.transactions[0];
        const r = await api.call('PUT', `/api/transactions/${mine.id}`, { type: 'expense', amount: 1, date: h.todayISO(), categoryId: 1, note: 'hack' }, other.token);
        return r.status === 404 ? 'Not found (404)' : `Unexpected (${r.status})`; } },
    ],
  }));

  // ---------------------------------------------------------------- 7. WHITE-BOX TESTING
  suites.push(await h.runSuite({
    title: 'Practical 11 - White-box testing of loginUser() (every branch + condition)',
    headers: ['Branch tested', 'Input condition'],
    cases: [
      { id: 'WB01', a: 'if (condition: email empty)', b: 'Empty email', expected: 'Invalid Input', run: async () => (await auth.loginUser('', PW)).status },
      { id: 'WB02', a: 'if (condition: password empty)', b: 'Empty password', expected: 'Invalid Input', run: async () => (await auth.loginUser(seeded, '')).status },
      { id: 'WB03', a: 'if (condition: email malformed)', b: 'Email "abc" without @', expected: 'Invalid Input', run: async () => (await auth.loginUser('abc', PW)).status },
      { id: 'WB04', a: 'else-if (checkCredentials true)', b: 'Correct credentials', expected: 'Login Successful', run: async () => (await auth.loginUser(seeded, PW)).status },
      { id: 'WB05', a: 'else (wrong password)', b: 'Existing email, wrong password', expected: 'Access Denied', run: async () => (await auth.loginUser(seeded, 'Wrong@999')).status },
      { id: 'WB06', a: 'else (unknown user)', b: 'Email not registered', expected: 'Access Denied', run: async () => (await auth.loginUser('nobody@test.edu', PW)).status },
    ],
  }));

  await api.close();
  h.save('Practical 11 - Test Case Document', suites);
  return suites;
}

module.exports = { run };
if (require.main === module) run().then((s) => { process.exitCode = s.every((x) => x.passed === x.total) ? 0 : 1; setTimeout(() => process.exit(), 50); });
