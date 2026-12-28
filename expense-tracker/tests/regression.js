'use strict';
// PRACTICAL 12 (section 9) - Regression testing
//   1) BEFORE changing any code:   npm run regression:baseline     (saves the current results)
//   2) Make ONE small change (e.g. change PASSWORD.MAX in src/config.js, or fix a bug)
//   3) AFTER the change:           npm run regression              (compares with the baseline)
const fs = require('fs');
const path = require('path');
const h = require('./harness');

const BASELINE = path.join(__dirname, '..', 'test-results', 'regression-baseline.json');

async function run({ saveBaseline = process.argv.includes('--baseline') } = {}) {
  const api = await h.startServer();
  const PW = 'Admin@123';
  const u = await h.newUser(api, PW);
  const W = 'Working', N = 'Not working';
  const checks = [
    ['RT01', 'Valid login', async () => (await api.call('POST', '/api/auth/login', { email: u.email, password: PW })).status === 200],
    ['RT02', 'Invalid login is rejected', async () => (await api.call('POST', '/api/auth/login', { email: u.email, password: 'Wrong@999' })).status === 401],
    ['RT03', 'Logout ends the session', async () => {
      const l = await api.call('POST', '/api/auth/login', { email: u.email, password: PW });
      await api.call('POST', '/api/auth/logout', {}, l.body.token);
      return (await api.call('GET', '/api/auth/me', undefined, l.body.token)).status === 401; }],
    ['RT04', 'Registration with valid data', async () => (await api.call('POST', '/api/auth/register', { name: 'Reg Test', email: h.uniqueEmail('rt'), password: 'Valid@1234', confirmPassword: 'Valid@1234' })).status === 201],
    ['RT05', 'Password length validation', async () => {
      const short = await api.call('POST', '/api/auth/register', { name: 'Reg Test', email: h.uniqueEmail('rt'), password: 'Ab1', confirmPassword: 'Ab1' });
      return short.status === 400; }],
    ['RT06', 'Add expense', async () => {
      const cats = (await api.call('GET', '/api/categories', undefined, u.token)).body.categories;
      return (await api.call('POST', '/api/transactions', { type: 'expense', amount: 99, date: h.todayISO(), categoryId: cats[0].id }, u.token)).status === 201; }],
    ['RT07', 'Budget alert at 80%', async () => {
      const cats = (await api.call('GET', '/api/categories', undefined, u.token)).body.categories;
      await api.call('PUT', '/api/budgets', { categoryId: cats[1].id, amount: 100 }, u.token);
      const r = await api.call('POST', '/api/transactions', { type: 'expense', amount: 85, date: h.todayISO(), categoryId: cats[1].id }, u.token);
      return r.body.alerts?.some((a) => a.status === 'warning'); }],
  ];

  const baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : null;
  const now = {};
  for (const [id, , fn] of checks) { try { now[id] = (await fn()) ? W : N; } catch { now[id] = N; } }

  const rows = checks.map(([id, name]) => [id, name, baseline ? baseline[id] || '-' : '(run baseline first)', now[id], now[id] === W && (!baseline || baseline[id] === W) ? 'Pass' : 'Fail']);
  const hdr = ['Test ID', 'Existing functionality', 'Before modification', 'After modification', 'Status'];
  console.log(`\n${h.C.b}Practical 12 - Regression testing${h.C.x}`);
  h.printTable(hdr, rows);
  const passed = rows.filter((r) => r[4] === 'Pass').length;
  console.log(`${passed === rows.length ? h.C.g : h.C.r}${passed}/${rows.length} passed${h.C.x}`);

  if (saveBaseline) { fs.writeFileSync(BASELINE, JSON.stringify(now, null, 2)); console.log('\nBaseline saved. Now make ONE small change and run: npm run regression'); }
  else if (!baseline) console.log('\nTip: run "npm run regression:baseline" BEFORE modifying code, then "npm run regression" after.');
  h.save('Practical 12 - Regression Testing', [{ md: `### Regression results\n\n${h.toMarkdown(hdr, rows)}\n` }]);
  await api.close();
  return [{ passed, total: rows.length }];
}
module.exports = { run };
if (require.main === module) run().then((s) => { process.exitCode = s.every((x) => x.passed === x.total) ? 0 : 1; setTimeout(() => process.exit(), 50); });
