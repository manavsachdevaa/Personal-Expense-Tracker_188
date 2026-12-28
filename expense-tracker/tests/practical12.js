'use strict';
// PRACTICAL 12 - Functional (black-box) testing, Equivalence Partitioning and Boundary Value Analysis
// The tests talk to the real HTTP API exactly like the browser does, without looking at the source code.
const h = require('./harness');
const { PASSWORD } = require('../src/config');

async function run() {
  const api = await h.startServer();
  const PW = 'Admin@123';
  const user = await h.newUser(api, PW);
  const suites = [];

  // password of an exact length that satisfies the other rules (letter + digit)
  const pwOfLength = (n) => 'A1' + 'b'.repeat(Math.max(0, n - 2));
  const tryRegister = async (password) => {
    const r = await api.call('POST', '/api/auth/register', { name: 'Black Box', email: h.uniqueEmail('bb'), password, confirmPassword: password });
    return r.status === 201 ? 'Accepted' : 'Rejected';
  };

  // ---------------------------------------------------------------- 4. FUNCTIONAL TESTING
  suites.push(await h.runSuite({
    title: 'Practical 12 - Functional testing (black box)',
    headers: ['Test scenario', 'Input'],
    cases: [
      { id: 'FT01', a: 'Valid login', b: 'Correct credentials', expected: 'Dashboard opens', run: async () => {
        const l = await api.call('POST', '/api/auth/login', { email: user.email, password: PW });
        const d = await api.call('GET', '/api/dashboard', undefined, l.body.token);
        return l.status === 200 && d.status === 200 ? 'Dashboard opens' : `Failed (${l.status}/${d.status})`; } },
      { id: 'FT02', a: 'Invalid password', b: 'Wrong password', expected: 'Error message: Invalid email or password.', run: async () => {
        const l = await api.call('POST', '/api/auth/login', { email: user.email, password: 'Wrong@999' });
        return `Error message: ${l.body.error}`; } },
      { id: 'FT03', a: 'Empty email', b: 'Blank', expected: 'Validation message: Email is required.', run: async () => {
        const l = await api.call('POST', '/api/auth/login', { email: '', password: PW });
        return `Validation message: ${l.body.details?.email}`; } },
      { id: 'FT04', a: 'Empty password', b: 'Blank', expected: 'Validation message: Password is required.', run: async () => {
        const l = await api.call('POST', '/api/auth/login', { email: user.email, password: '' });
        return `Validation message: ${l.body.details?.password}`; } },
      { id: 'FT05', a: 'Logout', b: 'Click logout', expected: 'Session ended, login page opens', run: async () => {
        const l = await api.call('POST', '/api/auth/login', { email: user.email, password: PW });
        const out = await api.call('POST', '/api/auth/logout', {}, l.body.token);
        const after = await api.call('GET', '/api/auth/me', undefined, l.body.token);
        return out.status === 200 && after.status === 401 ? 'Session ended, login page opens' : 'Session still active'; } },
      { id: 'FT06', a: 'Unknown email vs wrong password', b: 'Compare both error messages', expected: 'Same message (REQ 4.1-5)', run: async () => {
        const a = await api.call('POST', '/api/auth/login', { email: 'nobody@test.edu', password: PW });
        const b = await api.call('POST', '/api/auth/login', { email: user.email, password: 'Wrong@999' });
        return a.body.error === b.body.error ? 'Same message (REQ 4.1-5)' : 'Messages differ'; } },
      { id: 'FT07', a: 'Register new account', b: 'Valid name, email, password', expected: 'Account created', run: async () => (await tryRegister('Valid@1234')) === 'Accepted' ? 'Account created' : 'Failed' },
      { id: 'FT08', a: 'Register with existing email', b: 'Same email twice', expected: 'Error: already registered', run: async () => {
        const r = await api.call('POST', '/api/auth/register', { name: 'Dup', email: user.email, password: PW, confirmPassword: PW });
        return r.status === 409 ? 'Error: already registered' : `Unexpected (${r.status})`; } },
      { id: 'FT09', a: 'Add expense', b: 'Amount 250, Food, today', expected: 'Saved', run: async () => {
        const cats = (await api.call('GET', '/api/categories', undefined, user.token)).body.categories;
        const r = await api.call('POST', '/api/transactions', { type: 'expense', amount: 250, date: h.todayISO(), categoryId: cats[0].id, note: 'ft09' }, user.token);
        return r.status === 201 ? 'Saved' : 'Failed'; } },
      { id: 'FT10', a: 'Add expense with negative amount', b: '-50', expected: 'Validation message', run: async () => {
        const cats = (await api.call('GET', '/api/categories', undefined, user.token)).body.categories;
        const r = await api.call('POST', '/api/transactions', { type: 'expense', amount: -50, date: h.todayISO(), categoryId: cats[0].id }, user.token);
        return r.status === 400 && r.body.details?.amount ? 'Validation message' : 'Accepted wrongly'; } },
    ],
  }));

  // ---------------------------------------------------------------- 5. EQUIVALENCE PARTITIONING
  suites.push(await h.runSuite({
    title: `Practical 12 - Equivalence Partitioning (password length ${PASSWORD.MIN}-${PASSWORD.MAX})`,
    headers: ['Partition', 'Input length'],
    okLabel: 'Pass',
    cases: [
      { id: 'EP01', a: 'Invalid partition (too short)', b: '5', expected: 'Rejected', run: () => tryRegister(pwOfLength(5)) },
      { id: 'EP02', a: 'Valid partition', b: '10', expected: 'Accepted', run: () => tryRegister(pwOfLength(10)) },
      { id: 'EP03', a: 'Invalid partition (too long)', b: '20', expected: 'Rejected', run: () => tryRegister(pwOfLength(20)) },
      { id: 'EP04', a: 'Invalid partition (no digit)', b: '10 letters only', expected: 'Rejected', run: () => tryRegister('abcdefghij') },
    ],
  }));

  // ---------------------------------------------------------------- 6. BOUNDARY VALUE ANALYSIS
  const b = (n, exp) => ({ id: `BVA0${n.i}`, a: String(n.len), b: n.note, expected: exp, run: () => tryRegister(pwOfLength(n.len)) });
  suites.push(await h.runSuite({
    title: 'Practical 12 - Boundary Value Analysis (password length)',
    headers: ['Password length', 'Boundary'],
    cases: [
      b({ i: 1, len: PASSWORD.MIN - 1, note: 'just below minimum' }, 'Rejected'),
      b({ i: 2, len: PASSWORD.MIN, note: 'minimum' }, 'Accepted'),
      b({ i: 3, len: PASSWORD.MIN + 1, note: 'just above minimum' }, 'Accepted'),
      b({ i: 4, len: PASSWORD.MAX - 1, note: 'just below maximum' }, 'Accepted'),
      b({ i: 5, len: PASSWORD.MAX, note: 'maximum' }, 'Accepted'),
      b({ i: 6, len: PASSWORD.MAX + 1, note: 'just above maximum' }, 'Rejected'),
    ],
  }));

  await api.close();
  h.save('Practical 12 - Functional Testing Report', suites);
  return suites;
}
module.exports = { run };
if (require.main === module) run().then((s) => { process.exitCode = s.every((x) => x.passed === x.total) ? 0 : 1; setTimeout(() => process.exit(), 50); });
