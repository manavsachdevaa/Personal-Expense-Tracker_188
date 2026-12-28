'use strict';
const { db } = require('../db/database');
const revoke = (jti, exp) => {
  db.prepare('INSERT OR IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)').run(jti, exp);
  db.prepare('DELETE FROM revoked_tokens WHERE expires_at < ?').run(Math.floor(Date.now() / 1000));
};
const isRevoked = (jti) => !!db.prepare('SELECT 1 AS x FROM revoked_tokens WHERE jti = ?').get(jti);
module.exports = { revoke, isRevoked };
