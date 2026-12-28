'use strict';
const { HttpError } = require('../utils/errors');
const { validateName, sanitizeText } = require('../utils/validators');
const userModel = require('../models/userModel');
const auth = require('../services/authService');
module.exports = {
  async update(ctx) {
    const name = (ctx.body || {}).name;
    if (!validateName(name)) throw new HttpError(400, 'Enter your name (2-50 characters).', { name: 'Enter your name (2-50 characters).' });
    userModel.updateName(ctx.user.id, sanitizeText(name, 50));
    return { user: auth.publicUser(userModel.findById(ctx.user.id)) };
  },
  async changePassword(ctx) {
    const b = ctx.body || {};
    if (b.confirmPassword !== undefined && b.confirmPassword !== b.newPassword)
      throw new HttpError(400, 'Passwords do not match.', { confirmPassword: 'Passwords do not match.' });
    return auth.changePassword(ctx.user.id, b.currentPassword, b.newPassword);
  },
};
