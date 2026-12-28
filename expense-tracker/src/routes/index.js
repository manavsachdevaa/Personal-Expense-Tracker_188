'use strict';
const r = require('../core/router');
const auth = require('../controllers/authController');
const profile = require('../controllers/profileController');
const tx = require('../controllers/transactionController');
const cat = require('../controllers/categoryController');
const budget = require('../controllers/budgetController');
const dash = require('../controllers/dashboardController');
const report = require('../controllers/reportController');
const exp = require('../controllers/exportController');

const open = { auth: false };
r.get('/api/health', open, async () => ({ status: 'ok' }));
// Authentication (SRS 4.1)
r.post('/api/auth/register', open, auth.register);
r.post('/api/auth/login', open, auth.login);
r.post('/api/auth/logout', {}, auth.logout);
r.get('/api/auth/me', {}, auth.me);
// Profile
r.put('/api/profile', {}, profile.update);
r.put('/api/profile/password', {}, profile.changePassword);
// Transactions (SRS 4.2)
r.get('/api/transactions', {}, tx.list);
r.post('/api/transactions', {}, tx.create);
r.put('/api/transactions/:id', {}, tx.update);
r.del('/api/transactions/:id', {}, tx.remove);
// Categories (SRS 4.3)
r.get('/api/categories', {}, cat.list);
r.post('/api/categories', {}, cat.create);
r.put('/api/categories/:id', {}, cat.rename);
r.del('/api/categories/:id', {}, cat.remove);
// Budgets (SRS 4.4)
r.get('/api/budgets', {}, budget.get);
r.put('/api/budgets', {}, budget.set);
r.del('/api/budgets/:id', {}, budget.remove);
// Dashboard, reports, export (SRS 4.5, 4.6)
r.get('/api/dashboard', {}, dash.get);
r.get('/api/reports/summary', {}, report.summary);
r.get('/api/export/csv', {}, exp.csv);
r.get('/api/export/pdf', {}, exp.pdf);
