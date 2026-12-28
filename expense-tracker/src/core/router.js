'use strict';
// A very small Express-style router.
const routes = [];
function add(method, pattern, opts, handler) {
  const keys = [];
  const regex = new RegExp('^' + pattern.replace(/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  routes.push({ method, regex, keys, auth: opts.auth !== false, handler });
}
const get = (p, o, h) => add('GET', p, o, h);
const post = (p, o, h) => add('POST', p, o, h);
const put = (p, o, h) => add('PUT', p, o, h);
const del = (p, o, h) => add('DELETE', p, o, h);

function match(method, pathname) {
  for (const r of routes) {
    if (r.method !== method) continue;
    const m = r.regex.exec(pathname);
    if (m) return { route: r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}
module.exports = { get, post, put, del, match };
