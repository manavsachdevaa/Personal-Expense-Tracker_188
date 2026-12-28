'use strict';
const auth = require('../services/authService');
module.exports = {
  async register(ctx) { ctx.status = 201; return { user: await auth.register(ctx.body || {}), message: 'Account created. Please log in.' }; },
  async login(ctx) { return auth.login(ctx.body); },
  async logout(ctx) { return auth.logout(ctx.tokenPayload); },
  async me(ctx) { return { user: ctx.user }; },
};
