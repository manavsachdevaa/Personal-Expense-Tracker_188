'use strict';
const http = require('http');
const { match } = require('./core/router');
const { serveStatic } = require('./core/static');
const { applySecurityHeaders } = require('./middleware/security');
const { requireAuth } = require('./middleware/auth');
const { HttpError } = require('./utils/errors');
const { MAX_BODY_BYTES } = require('./config');
require('./routes');

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY_BYTES) { reject(new HttpError(413, 'Request is too large.')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new HttpError(400, 'Request body must be valid JSON.')); }
    });
    req.on('error', reject);
  });
}

const sendJson = (res, status, data) => {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-store' });
  res.end(body);
};

async function handle(req, res) {
  applySecurityHeaders(res);
  const url = new URL(req.url, 'http://localhost');
  const { pathname } = url;
  if (!pathname.startsWith('/api/')) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    return serveStatic(req, res, pathname);
  }
  try {
    const found = match(req.method, pathname);
    if (!found) throw new HttpError(404, 'Endpoint not found.');
    const ctx = { req, res, params: found.params, query: Object.fromEntries(url.searchParams), status: 200, user: null, body: null };
    if (found.route.auth) requireAuth(ctx);
    if (['POST', 'PUT', 'PATCH'].includes(req.method)) ctx.body = await readJson(req);
    const result = await found.route.handler(ctx);
    if (result && result.raw) {
      res.writeHead(200, { 'Content-Type': result.type, 'Content-Disposition': `attachment; filename="${result.filename}"`,
        'Content-Length': Buffer.byteLength(result.data), 'Cache-Control': 'no-store' });
      return res.end(result.data);
    }
    sendJson(res, ctx.status, result);
  } catch (err) {
    if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message, details: err.details });
    console.error('Unexpected error:', err);
    sendJson(res, 500, { error: 'Something went wrong on the server. Your data was not changed.' });
  }
}

function createServer() { return http.createServer((req, res) => { handle(req, res); }); }
module.exports = { createServer };
