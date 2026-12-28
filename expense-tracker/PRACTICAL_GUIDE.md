# Step-by-step guide: Practicals 11, 12 and 13

**Your project is the Personal Expense Tracker (Kharcha). Your module is the Login Module** (SRS 4.1: registration, login, logout).
The PDF manual uses "Student Management System" only as an *example*. In your file write:

* **Project name:** Personal Expense Tracker (Kharcha)
* **Module name:** Login Module (User Registration and Authentication)
* **Module description:** This module registers users, authenticates them with email and password, issues a JWT session token, and ends the session on logout.

Everything below is already coded. Your job: **run it, read the real output, take screenshots, paste the tables into your Word file.**
Every command is run in the VS Code terminal (`` Ctrl+` ``) from the project folder.

---------------------------------------------------------------------
# PRACTICAL 11 - Unit & Integration Testing   (deliverable: Test Case Document)

### Step 1 - Select the module and functions (manual items 1-2)
Module = Login Module. Source file to attach: **`src/services/authService.js`** (plus `src/utils/validators.js`, `password.js`, `jwt.js`).
Functions tested (more than the 3 required):

| Function | File |
|---|---|
| `validateEmail()`, `validatePassword()` | `src/utils/validators.js` |
| `hashPassword()`, `verifyPassword()` | `src/utils/password.js` |
| `checkCredentials()`, `loginUser()` | `src/services/authService.js` |
| `generateToken()`, `verifyToken()` | `src/utils/jwt.js` |

### Step 2 - Run the tests
```
npm run test:p11
```
The terminal prints three tables: **Unit (UT01-UT13)**, **Integration (IT01-IT11)** and **White box (WB01-WB06)** with Expected output, Actual output and Pass/Fail. The same tables are saved as Markdown in
`test-results/practical-11-test-case-document.md` (open it in VS Code with `Ctrl+Shift+V` to preview, then copy the tables).

### Step 3 - Build the practical file (use the manual's section numbers)
1. **Project / Module name / description** - text above.
2. **Source code** - paste `loginUser()` and `checkCredentials()` from `src/services/authService.js` (or attach the file).
3. **Unit testing table** - copy the UT table. (Manual asks min 5; you have 13.)
4. **Integration testing table** - copy the IT table (min 3; you have 11). IT01-IT07 are Login-related.
5. **White box testing** - paste the three-branch code (below) and the WB table.
   ```js
   if (!email || !password || !validateEmail(email)) return { status: 'Invalid Input' };   // branch 1
   const user = await verifyCredentials(email, password);
   if (user) return { status: 'Login Successful', ... };                                    // branch 2
   return { status: 'Access Denied' };                                                      // branch 3
   ```
   Explain: branch 1 has three conditions (WB01 empty email, WB02 empty password, WB03 malformed email) - this is **condition coverage**; WB04 covers branch 2; WB05 + WB06 cover branch 3. Result: **100% branch coverage**.
6. **Screenshots** - screenshot the VS Code terminal showing each table with the green "Pass" column. Also screenshot the website login page (valid and invalid login) for visual proof.
7. **Result** - "Unit testing, integration testing and white box testing were performed on the Login Module of the Personal Expense Tracker, and all 30 test cases passed."

> Practice with the UI too: open http://localhost:3000, try login with the wrong password and note the message *"Invalid email or password."*

---------------------------------------------------------------------
# PRACTICAL 12 - Functional & Performance Testing   (deliverable: Testing Report)

### Step 1 - Run the module (manual A-1)
Start the app with `npm start` and keep it running (open a **second** terminal for the commands below).

### Step 2 - Functional (black-box) + Equivalence Partitioning + Boundary Value Analysis
```
npm run test:p12
```
Prints and saves (`test-results/practical-12-functional-testing-report.md`):
* **FT01-FT10** functional tests (valid login, wrong password, empty email, empty password, logout, ...)
* **EP01-EP04** equivalence partitions for password length 8-16 (5 -> rejected, 10 -> accepted, 20 -> rejected, letters-only -> rejected)
* **BVA01-BVA06** boundary values 7, 8, 9, 15, 16, 17

Also do the **manual UI check** and take screenshots (the manual expects them): in the browser perform FT01-FT05 yourself - valid login opens the Dashboard, wrong password shows the red error, blank fields show the validation text under each box, **Log out** returns to the login page.
Explain the password rule in your report: *"Password must be 8-16 characters with at least one letter and one number"* (that is where the boundaries 8 and 16 come from).

### Step 3 - Load testing (expected workload: up to 50 concurrent users, SRS 5.1) and Stress testing
```
npm run test:load
```
It starts a temporary server on port 3999, and for 1, 10, 25, 50 users (**LT01-LT04**) and 75, 100, 200 users (**ST01-ST03**) each user logs in and opens the dashboard at the same moment. It prints average response time, % successful requests and an observation, and saves `test-results/practical-12-load-and-stress-testing.md`.
**Your numbers will differ from the manual's example - that is correct.** Write down your computer (CPU cores / RAM; the script prints it). Comment on the result, e.g. "response time grows with users because password hashing is deliberately slow; at 50 users the average was below the 2-second SRS limit".
*(Optional JMeter route: Thread Group -> HTTP Request POST `http://localhost:3000/api/auth/login`, body `{"email":"...","password":"..."}`, header `Content-Type: application/json`, 50 threads, ramp-up 1 s. Only test your own machine.)*

### Step 4 - Regression testing (manual items 6 and section 9)
1. **Before** changing anything: `npm run regression:baseline` (saves "Working" status of RT01-RT07).
2. Make **one small change** in `src/config.js`, for example change `PASSWORD: { MIN: 8, MAX: 16 }` to `MIN: 6` (or fix any bug). Write what you changed.
3. **After** the change: `npm run regression`. The table shows *Before modification / After modification / Status* exactly like the manual.
4. Interesting extra: now run `npm run test:p12` - the EP/BVA tests that depended on the old rule fail, which proves why regression testing is needed. **Undo your change** afterwards (put `MIN: 8` back) and re-run to see everything pass.

### Step 5 - Write the Testing Report
Sections in the manual's order: Project/module/description -> Functional testing table -> Equivalence partitioning table -> BVA table -> Load testing table -> Stress testing table -> Regression table -> Screenshots -> Result.
Result sentence: *"Functional and performance testing were performed, and the behaviour of the Login Module under different testing conditions was analyzed."*
Minimum required (you exceed all): Functional 5, EP 3, BVA 6, Load 3, Stress 3, Regression 3.

---------------------------------------------------------------------
# PRACTICAL 13 - Agile Workflow & Project Management   (deliverable: Agile Sprint Board)

The manual allows Trello, GitHub Projects or MS Word. A ready-made board is included: **`agile/scrum-board.html`**.

### Step 1 - Open the board
In VS Code right-click `agile/scrum-board.html` > **Reveal in File Explorer** and double-click it (opens in your browser). It already contains the 5 sections the manual asks for: **Team details, Product backlog (8 user stories), Sprint planning (2 sprints), Scrum board, Sprint backlog, Sprint review**.

### Step 2 - Make it yours
* Replace names / roles in the `TEAM` list at the top of the `<script>` in the HTML file if your roles differ. Suggested: Product Owner (requirements, prioritisation), Scrum Master (sprint coordination), two Developers (one also testing and documentation).
* The user stories come from your SRS: PB01 register/login, PB02 logout, PB03 transactions, PB04 categories, PB05 budgets and alerts, PB06 filter/sort, PB07 charts, PB08 export. Story points and priorities are editable in the `BACKLOG` list.

### Step 3 - Demonstrate the workflow (what the examiner wants to see)
1. Pick **Sprint 1** in the Scrum board section - show tasks in *To Do / In Progress / Testing / Done*.
2. **Drag** a card (or use the arrow buttons) to move it from To Do to In Progress to Testing to Done. Add a new task with the "Add task" box.
3. Scroll to **Sprint review** - the counts (total, completed, in progress, pending) update automatically. Fill in *Challenges* (e.g. "Input validation errors") and *Further improvements*.
4. Switch to **Sprint 2** and repeat. Take screenshots: one before moving cards, one after, plus the review. **Print / Save as PDF** gives a one-click document.

### Step 4 - Doing it in Trello instead (optional)
Create a Trello board "Personal Expense Tracker" -> add lists **To Do, In Progress, Testing, Done** -> create a card per task (T01...) -> add members and labels -> move cards across lists -> screenshot. For GitHub Projects: New project -> Board template -> add the same columns -> add issues as cards.

### Step 5 - Practical file
Project name -> Team details -> Product backlog -> Sprint planning -> Sprint backlog -> Scrum board screenshot -> Sprint review -> Result: *"Agile project management was demonstrated using product backlog, sprint planning, task allocation and Scrum Board."* (Minimum: 5 user stories, 2 sprints, 1 board - done.)

---------------------------------------------------------------------
# How the project was built (be ready to explain in viva)

Follow the same order when asked "how did you make this":
1. **Requirements** - read the SRS: 6 feature areas (auth, transactions, categories, budgets, reports, export) + non-functional rules.
2. **Database design** (`src/db/database.js`) - 5 tables: users, categories, transactions, budgets, revoked_tokens; foreign keys link every record to its user.
3. **Models** (`src/models`) - only SQL, with `?` placeholders (stops SQL injection).
4. **Services** (`src/services`) - business rules: password policy, login branches, 80%/100% budget alert logic, report maths.
5. **Controllers + routes** - turn HTTP requests into service calls and return JSON; `middleware/auth.js` checks the JWT on every protected route.
6. **Front end** (`public/`) - single-page app: a hash router (`app.js`), one file per screen (`pages/`), safe HTML templates (`ui.js`) that escape user text, SVG charts (`charts.js`).
7. **Testing** (`tests/`) - unit -> integration -> white box -> black box -> load/stress -> regression (Practicals 11-12).
8. **Agile** - backlog, 2 sprints, Scrum board (Practical 13).

### Likely viva questions
* *Why scrypt instead of plain hashing?* Salted and deliberately slow, so stolen hashes are hard to crack.
* *How does logout work with JWT?* The token's unique id (`jti`) is stored in `revoked_tokens`; the auth middleware rejects it.
* *Why the same error for unknown email and wrong password?* To avoid revealing which emails are registered (REQ 4.1-5).
* *Difference between load and stress testing?* Load = expected users (50); stress = beyond capacity to see how it fails.
* *What is regression testing?* Re-running old tests after a change to make sure nothing else broke.
