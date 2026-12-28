'use strict';
const { summary } = require('../services/reportService');
module.exports = { async summary(ctx) { return summary(ctx.user.id, ctx.query); } };
