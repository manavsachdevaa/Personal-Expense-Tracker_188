# Kharcha - Personal Expense Tracker

Software Engineering project, KIET Deemed To Be University. Built exactly to the **SRS v1.0** (Personal Expense Tracker).
Web app: Node.js REST API + SQL database + responsive HTML/CSS/JS front end. **No `npm install` needed** (zero dependencies).

---------------------------------------------------------------------
## 1. Run it in VS Code (5 steps)

1. **Install Node.js 22 or newer** (the LTS download from https://nodejs.org). Check: open a terminal and type `node -v` - it must show `v22` or higher.
2. **Unzip** `kharcha-expense-tracker.zip`.
3. In VS Code choose **File > Open Folder...** and select the unzipped `expense-tracker` folder.
4. Open the built-in terminal: **Terminal > New Terminal** (shortcut ``Ctrl + ` ``) and run:
   ```
   npm start
   ```
   You will see `Running at http://localhost:3000`. (Or press **F5**, choose "Run Kharcha".)
5. Open **http://localhost:3000** in Chrome / Edge / Firefox. Click **Create account**, register, log in.

**Want data to look at straight away?** Open a second terminal and run `npm run seed`, then log in with
`demo@kharcha.com` / `Demo@1234` (6 months of sample transactions, budgets and alerts).

Stop the server with `Ctrl + C`. Your data is stored in `data/expense-tracker.db`; delete that file to start fresh.

| Command | What it does |
|---|---|
| `npm start` | Start the website at http://localhost:3000 |
| `npm run dev` | Same, but restarts automatically when you edit code |
| `npm run seed` | Create the demo account with sample data |
| `npm test` | Run Practical 11 + 12 tests (57 test cases) |
| `npm run test:load` | Load and stress test (Practical 12) |
| `npm run regression:baseline` / `npm run regression` | Regression testing before / after a change |

Port already in use? Run `set PORT=3001 && npm start` (Windows cmd) or `PORT=3001 npm start` (Mac/Linux), or copy `.env.example` to `.env` and edit it.

---------------------------------------------------------------------
## 2. SRS requirement -> where it is implemented

| SRS | Requirement | Backend | Front end |
|---|---|---|---|
| 4.1 REQ-1,2 | Register with name/email/password, validation, no duplicate emails | `services/authService.js` (`register`), `utils/validators.js` | `pages/auth.js` |
| 4.1 REQ-3 | Password stored hashed (salted scrypt = bcrypt equivalent) | `utils/password.js` | - |
| 4.1 REQ-4,5 | Login issues JWT; generic error for bad credentials | `authService.loginUser / login`, `utils/jwt.js` | `pages/auth.js` |
| 4.1 REQ-6 | Logout invalidates token | `authService.logout`, `models/tokenModel.js` (revoked tokens) | `app.js` |
| 4.2 | Add / edit / delete / list transactions, filters, sorting | `controllers/transactionController.js`, `models/transactionModel.js` | `pages/transactions.js`, `txform.js` |
| 4.3 | 7 default categories, custom categories, no orphan transactions | `controllers/categoryController.js` | `pages/categories.js` |
| 4.4 | Overall + category budgets, alerts at 80% and 100%, monthly reset | `services/budgetService.js` | `pages/budget.js`, dashboard banners |
| 4.5 | Dashboard summary, pie chart, bar/line trend | `controllers/dashboardController.js`, `services/reportService.js` | `pages/dashboard.js`, `pages/reports.js`, `charts.js` |
| 4.6 | Export CSV and PDF (respecting filters) | `controllers/exportController.js`, `utils/csv.js`, `utils/pdf.js` | Transactions + Reports pages |
| 5.1 Performance | Dashboard < 2 s, 50 concurrent users | indexed SQL queries | proven by `npm run test:load` |
| 5.2 Safety | Atomic saves, confirm before delete | `db/database.js` (`transaction()`) | `confirmDialog()` in `ui.js` |
| 5.3 Security | JWT on every data route, parameterised SQL, output escaping, security headers, users see only their own data | `middleware/`, `models/`, `html` template in `ui.js` | - |
| 5.4 Usability | Responsive (360 px+), first-use guide, in-app Help | - | `styles.css`, `pages/help.js`, dashboard welcome card |
| 6 Legal | Privacy notice | - | `privacy.js` |

**Design decisions** (the SRS left these as "TBD" or "e.g."):
* **Database (TBD-1)**: SQLite - a real relational SQL database, built into Node.js 22, so nothing to install. The SQL is plain and portable to MySQL.
* **Password hashing**: `scrypt` from Node's crypto module (salted, slow, memory-hard) - allowed by REQ 4.1-3 ("bcrypt or equivalent").
* **Charts**: native SVG charts (no CDN, works offline) instead of Chart.js. Same pie + bar/line output required by REQ 4.5.
* **Password reset by e-mail (TBD-2)** and **admin role (TBD-4)** are listed as future scope in the SRS and are not built.
* **Password rule** (used for Practical 12 boundary testing): 8-16 characters with at least one letter and one digit.

---------------------------------------------------------------------
## 3. Folder structure
```
expense-tracker/
  server.js                 entry point
  src/
    app.js, config.js       HTTP server, settings
    core/                   router.js (tiny Express-style router), static.js
    db/database.js          SQLite schema + atomic transaction helper
    models/                 SQL queries (users, categories, transactions, budgets, tokens)
    services/               business logic (authService = LOGIN MODULE, budgetService, reportService)
    controllers/            one file per feature, thin HTTP handlers
    routes/index.js         the REST API table
    middleware/             auth (JWT check), security headers
    utils/                  validators, jwt, password, csv, pdf, dates
  public/                   the website (index.html, css/, js/, js/pages/)
  tests/                    practical11.js, practical12.js, regression.js, loadtest.js, harness.js, seed-demo.js
  agile/scrum-board.html    Practical 13 board
  PRACTICAL_GUIDE.md        step-by-step guide for Practicals 11, 12, 13
```

## 4. REST API (all under /api, JSON)
`POST /auth/register` `POST /auth/login` `POST /auth/logout` `GET /auth/me` -
`GET|POST /transactions` `PUT|DELETE /transactions/:id` (filters: `from,to,categoryId,type,q,sort,order`) -
`GET|POST /categories` `PUT|DELETE /categories/:id` - `GET|PUT /budgets` `DELETE /budgets/:id` -
`GET /dashboard` `GET /reports/summary` `GET /export/csv` `GET /export/pdf` `PUT /profile` `PUT /profile/password`

## 5. Troubleshooting
* **"This project needs Node.js 22"** - install the latest LTS from nodejs.org, then reopen the VS Code terminal.
* **`npm` is not recognised** - restart VS Code after installing Node.
* **Port 3000 busy** - see the PORT tip above.
* **Blank page** - open the browser console (F12) and make sure you opened `http://localhost:3000`, not the HTML file directly.
