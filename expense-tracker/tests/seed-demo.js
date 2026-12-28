'use strict';
// Creates a demo account with ~6 months of realistic data:  npm run seed
// Login:  demo@kharcha.com  /  Demo@1234
const auth = require('../src/services/authService');
const userModel = require('../src/models/userModel');
const categoryModel = require('../src/models/categoryModel');
const txModel = require('../src/models/transactionModel');
const budgetModel = require('../src/models/budgetModel');
const { toISO } = require('../src/utils/dates');

(async () => {
  const email = 'demo@kharcha.com';
  if (userModel.findByEmail(email)) { console.log('Demo user already exists: demo@kharcha.com / Demo@1234'); return; }
  const user = await auth.register({ name: 'Demo Student', email, password: 'Demo@1234', confirmPassword: 'Demo@1234' });
  const cat = Object.fromEntries(categoryModel.list(user.id).map((c) => [c.name, c.id]));
  const gym = categoryModel.create(user.id, 'Gym');
  const now = new Date();
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const add = (type, amount, d, category, note) => txModel.create(user.id, { type, amount, date: toISO(d > now ? now : d), categoryId: category, note }); // never in the future
  for (let m = 5; m >= 0; m--) {
    const y = now.getFullYear(), mo = now.getMonth() - m;
    const last = m === 0 ? now.getDate() : 28;
    add('income', 15000, new Date(y, mo, 1), cat.Other, 'Monthly allowance');
    if (m % 2 === 0) add('income', 3000 + Math.round(rnd() * 2000), new Date(y, mo, 12), cat.Other, 'Tutoring');
    add('expense', 3200, new Date(y, mo, Math.min(3, last)), cat.Bills, 'Hostel rent share');
    add('expense', 499, new Date(y, mo, Math.min(5, last)), cat.Bills, 'Mobile recharge');
    add('expense', 1500, new Date(y, mo, Math.min(6, last)), gym, 'Gym membership');
    for (let i = 0; i < 9; i++) add('expense', 80 + Math.round(rnd() * 320), new Date(y, mo, 1 + Math.floor(rnd() * last)), cat.Food, ['Canteen lunch', 'Chai and snacks', 'Dinner with friends', 'Groceries'][i % 4]);
    for (let i = 0; i < 3; i++) add('expense', 60 + Math.round(rnd() * 400), new Date(y, mo, 1 + Math.floor(rnd() * last)), cat.Travel, ['Metro card', 'Auto fare', 'Cab to station'][i]);
    add('expense', 600 + Math.round(rnd() * 1800), new Date(y, mo, 1 + Math.floor(rnd() * last)), cat.Shopping, 'Clothes');
    if (m % 2) add('expense', 800, new Date(y, mo, 14), cat.Education, 'Books and notes');
    if (m === 2) add('expense', 650, new Date(y, mo, 9), cat.Health, 'Pharmacy');
  }
  budgetModel.upsert(user.id, null, 12000);
  budgetModel.upsert(user.id, cat.Food, 2500);
  budgetModel.upsert(user.id, cat.Travel, 1200);
  console.log('Demo data created.\n  Email:    demo@kharcha.com\n  Password: Demo@1234');
})();
