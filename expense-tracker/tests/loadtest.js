'use strict';
// PRACTICAL 12 (sections 7-8) - Load testing and stress testing (no extra tools needed)
//   npm run test:load                        starts its own temporary server and tests it
//   node tests/loadtest.js --url http://localhost:3000     tests a server you already started
// Each "virtual user" logs in and then opens the dashboard (2 requests). Run ONLY on your own machine.
const { spawn } = require('child_process');
const os = require('os');
const path = require('path');
const h = require('./harness');

const LOAD = [1, 10, 25, 50];       // expected workload: up to 50 concurrent users (SRS 5.1)
const STRESS = [75, 100, 200];      // beyond expected capacity
const TIMEOUT_MS = 30000;

async function startChild(port) {
  const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(__dirname, '..', 'server.js')],
    { env: { ...process.env, PORT: String(port), DB_FILE: ':memory:' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((resolve, reject) => {
    child.stdout.on('data', (d) => { if (String(d).includes('Running at')) resolve(); });
    child.on('exit', (c) => reject(new Error('Server exited with code ' + c)));
    setTimeout(() => reject(new Error('Server did not start')), 10000);
  });
  return child;
}

async function oneUser(base, creds) {
  const times = []; let ok = true;
  try {
    let t = performance.now();
    const l = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(creds), signal: AbortSignal.timeout(TIMEOUT_MS) });
    times.push(performance.now() - t);
    if (!l.ok) return { ok: false, times };
    const { token } = await l.json();
    t = performance.now();
    const d = await fetch(base + '/api/dashboard', { headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    await d.arrayBuffer();
    times.push(performance.now() - t);
    ok = d.ok;
  } catch { ok = false; }
  return { ok, times };
}

async function level(base, creds, users) {
  const results = await Promise.all(Array.from({ length: users }, () => oneUser(base, creds)));
  const reqTimes = results.flatMap((r) => r.times);
  const avg = reqTimes.length ? reqTimes.reduce((a, b) => a + b, 0) / reqTimes.length / 1000 : 0;
  const success = (results.filter((r) => r.ok).length / users) * 100;
  return { users, avg, success };
}

const observe = (r) => (r.success < 100 ? 'Some requests failed' : r.avg < 1 ? 'Normal' : r.avg < 2 ? 'Slightly slow' : r.avg < 5 ? 'Slow response' : 'Very slow');

(async () => {
  const urlArg = process.argv.indexOf('--url');
  let child = null, base;
  if (urlArg > -1) base = process.argv[urlArg + 1].replace(/\/$/, '');
  else { child = await startChild(3999); base = 'http://localhost:3999'; }

  const creds = { email: `load${Date.now()}@test.edu`, password: 'Admin@123' };
  const reg = await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Load Tester', ...creds, confirmPassword: creds.password }) });
  if (!reg.ok) { console.error('Could not create the test user. Is the server running?'); child?.kill(); process.exit(1); }

  console.log(`${h.C.b}Practical 12 - Load & Stress testing${h.C.x}`);
  console.log(`${h.C.d}Machine: ${os.cpus().length} CPU cores, ${(os.totalmem() / 1e9).toFixed(1)} GB RAM, Node ${process.version}. Server: ${base}${h.C.x}`);
  await level(base, creds, 3); // warm-up (not recorded)

  const suites = [];
  for (const [title, prefix, levels] of [['Load testing (expected workload: up to 50 concurrent users)', 'LT', LOAD], ['Stress testing (beyond expected capacity)', 'ST', STRESS]]) {
    const rows = [];
    let i = 1;
    for (const n of levels) {
      const r = await level(base, creds, n);
      rows.push([`${prefix}0${i++}`, n, `${r.avg.toFixed(2)} sec`, `${r.success.toFixed(0)}%`, observe(r)]);
    }
    const hdr = ['Test ID', 'Concurrent users', 'Average response time', 'Successful requests (%)', 'Observation'];
    console.log(`\n${h.C.b}${title}${h.C.x}`);
    h.printTable(hdr, rows.map((r) => [...r.slice(0, 4), r[4]]).map((r) => [...r.slice(0, 4), r[4]]));
    suites.push({ md: `### ${title}\n\n${h.toMarkdown(hdr, rows)}\n` });
  }
  h.save('Practical 12 - Load and Stress Testing', suites, `\n_Measured on: ${os.cpus().length} CPU cores, ${(os.totalmem() / 1e9).toFixed(1)} GB RAM, Node ${process.version}. Values depend on your computer._\n`);
  child?.kill();
  process.exit(0);
})();
