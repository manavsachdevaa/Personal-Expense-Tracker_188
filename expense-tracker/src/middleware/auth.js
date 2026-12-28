'use strict';
// SRS 5.3: every data endpoint needs a valid, non-revoked JWT.
const { HttpError } = require('../utils/errors');
const { verifyToken } = require('../utils/jwt');
const tokenModel = require('../models/tokenModel');
const userModel = require('../models/userModel');

function requireAuth(ctx) {
  const header = ctx.req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const payload = verifyToken(token);
  if (!payload || tokenModel.isRevoked(payload.jti)) throw new HttpError(401, 'Please log in to continue.');
  const user = userModel.findById(payload.sub);
  if (!user) throw new HttpError(401, 'Please log in to continue.');
  ctx.user = { id: user.id, name: user.name, email: user.email };
  ctx.tokenPayload = payload;
}
module.exports = { requireAuth };
