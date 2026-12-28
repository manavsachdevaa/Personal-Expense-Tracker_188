'use strict';
// Tiny test harness used by Practicals 11-13.
// Every test case produces a row:  Test ID | col A | col B | Expected | Actual | Status
// The tables are printed to the terminal AND saved in /test-results/*.md so you can paste them into your practical file.
process.env.DB_FILE = ':memory:';   // tests never touch your real data
if (process.env.PORT === undefined) process.env.PORT = '0';
const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '..', 'test-results');
fs.mkdirSync(OUT_DIR, { recursive: true });

const C = { g: '\x1b[32m', r: '\x1b[31m', b: '\x1b[1m', d: '\x1b[2m', x: '\x1b[0m' };

function printTable(headers, rows) {
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
  const line = (cells, color) => '| ' + cells.map((c, i) => String(c).padEnd(widths[i])).join(' | ') + ' |';
  console.log(C.d + line(headers) + C.x);
  console.log(C.d + '|' + widths.map((w) => '-'.repeat(w + 2)).join('|') + '|' + C.x);
  rows.forEach((r) => {
    const status = r[r.length - 1];
    const ok = status === 'Pass' || status === 'Working';
    console.log(line(r).replace(/\| (\w+ ?)\s*\|$/, (m) => m.replace(status, (ok ? C.g : C.r) + status + C.x)));
  });
}

const toMarkdown = (headers, rows) =>
  ['| ' + headers.join(' | ') + ' |', '|' + headers.map(() => '---').join('|') + '|', ...rows.map((r) => '| ' + r.map((c) => String(c).replace(/\|/g, '\\|')).join(' | ') + ' |')].join('\n');

/**
 * cases: [{ id, a, b, expected, run: async () => actualString }]
 * Status is Pass when actual === expected.
 */
async function runSuite({ title, headers, cases, okLabel = 'Pass', badLabel = 'Fail' }) {
  console.log(`\n${C.b}${title}${C.x}`);
  const rows = [];
  for (const c of cases) {
    let actual;
    try { actual = String(await c.run()); } catch (err) { actual = 'ERROR: ' + err.message; }
    rows.push([c.id, c.a, c.b, c.expected, actual, actual === c.expected ? okLabel : badLabel]);
  }
  const hdr = ['Test ID', ...headers, 'Expected output', 'Actual output', 'Status'];
  printTable(hdr, rows);
  const passed = rows.filter((r) => r[r.length - 1] === okLabel).length;
  console.log(`${passed === rows.length ? C.g : C.r}${passed}/${rows.length} passed${C.x}`);
  return { title, headers: hdr, rows, passed, total: rows.length, md: `### ${title}\n\n${toMarkdown(hdr, rows)}\n` };
}

function save(name, suites, extra = '') {
  const stamp = new Date().toLocaleString('en-IN');
  const md = `# ${name}\n\n_Generated automatically on ${stamp} - Node ${process.version}_\n\n` + suites.map((s) => s.md).join('\n') + extra;
  const file = path.join(OUT_DIR, name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.md');
  fs.writeFileSync(file, md);
  console.log(`${C.d}Saved: ${path.relative(process.cwd(), file)}${C.x}`);
}

/** Start the real HTTP server on a random port and return a small API client. */
async function startServer() {
  const { createServer } = require('../src/app');
  const server = createServer();
  await new Promise((res) => server.listen(0, res));
  const base = `http://localhost:${server.address().port}`;
  const call = async (method, url, body, token) => {
    const res = await fetch(base + url, {
      method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const ct = res.headers.get('content-type') || '';
    return { status: res.status, body: ct.includes('json') ? await res.json() : await res.text() };
  };
  return { base, call, close: () => new Promise((r) => server.close(r)) };
}

let counter = 0;
const uniqueEmail = (p = 'user') => `${p}${Date.now()}${++counter}@test.edu`;

/** Register + log in a fresh user through the API. */
async function newUser(api, password = 'Admin@123') {
  const email = uniqueEmail();
  const reg = await api.call('POST', '/api/auth/register', { name: 'Test User', email, password, confirmPassword: password });
  const login = await api.call('POST', '/api/auth/login', { email, password });
  return { email, password, token: login.body.token, id: reg.body.user?.id };
}

const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

module.exports = { runSuite, save, startServer, newUser, uniqueEmail, todayISO, printTable, toMarkdown, C };
