# Stubbed: Event Ticket Booking System
 
A full-stack event ticketing app. Users register, browse and search upcoming events, book tickets and cancel
bookings. Admins manage events and seats. Built for the Incubyte TDD kata.
 
| Layer | Stack |
|---|---|
| Backend | Node.js, TypeScript, Express 4, `pg` (raw SQL), Zod, JWT, bcrypt |
| Database | PostgreSQL 16 (Docker) |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS 3, React Router |
| Tests | Jest + Supertest (backend, real DB), Vitest + Testing Library (frontend) |
 
## Features
 
- Register and log in with JWT authentication; role-based access (user and admin)
- Browse upcoming events; search by name, venue, category, date range and price range
- Book tickets with a quantity chooser; the Book button is disabled for sold-out or started events
- My Bookings page with Cancel only where cancellation is still allowed
- Admin console: add, edit and delete events, and add seats
- Atomic booking and cancellation, so seats can never be oversold, even under concurrent requests
 
## Run it locally
 
**Prerequisites:** Node 20+, Docker Desktop (for PostgreSQL).
 
### 1. Start the database
 
```bash
docker compose up -d
docker ps          # ticketing-db should show as "healthy"
```
 
This starts PostgreSQL 16 and creates two databases: `ticketing` (the app) and `ticketing_test` (the tests).
 
> **Port note:** the compose file maps the container to host port **5433** (`"5433:5432"`) so it does not
> clash with a PostgreSQL already installed on your machine (which usually owns 5432). If you have no local
> PostgreSQL you can change it back to `5432:5432`, but keep the port in `backend/.env` in sync.
 
### 2. Start the backend (http://localhost:4000)
 
```bash
cd backend
cp .env.example .env       # Windows PowerShell: copy .env.example .env
npm install
npm run seed               # creates the schema, the admin account and 8 sample events
npm run dev
```
 
Check it: open http://localhost:4000/api/health. You should see `{"status":"ok"}`.
 
### 3. Start the frontend (http://localhost:5173), in a second terminal
 
```bash
cd frontend
npm install
npm run dev
```
 
**Admin login (created by the seed script):** `admin@example.com` / `Admin@12345`
(override with `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` before seeding).
Public registration only ever creates normal users, so nobody can promote themselves to admin.
 
### Environment variables (`backend/.env`)
 
| Variable | Purpose | Default in `.env.example` |
|---|---|---|
| `PORT` | API port | `4000` |
| `DATABASE_URL` | App database | `postgres://postgres:postgres@localhost:5433/ticketing` |
| `TEST_DATABASE_URL` | Test database | `postgres://postgres:postgres@localhost:5433/ticketing_test` |
| `JWT_SECRET` | Token signing key. Change it outside local use | placeholder |
| `JWT_EXPIRES_IN` | Token lifetime | `1d` |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:5173` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | First admin created by `npm run seed` | see file |
 
### Troubleshooting
 
| Problem | Cause and fix |
|---|---|
| `password authentication failed for user "postgres"` | The app is talking to a different PostgreSQL than the Docker one, usually a local install on port 5432. Use port 5433 in `docker-compose.yml`, `DATABASE_URL` and `TEST_DATABASE_URL`, then `docker compose down -v && docker compose up -d`. |
| `ECONNREFUSED` on the database port | Docker Desktop is not running, or the container is not up yet. Run `docker compose up -d` and check `docker ps`. |
| Tests say database `ticketing_test` does not exist | The init script only runs on the first start. Run `docker compose down -v` then `docker compose up -d`. |
| Frontend shows "Cannot reach the server" | The backend is not running. Start it with `npm run dev` in `backend`. |
 
## Running the tests
 
```bash
# Backend (needs the Docker database running)
cd backend
npm test                  # run the suite
npm run test:coverage     # with a coverage table
 
# Frontend
cd frontend
npm test
npm run test:coverage
```
 
Backend tests run against the separate `ticketing_test` database and truncate it between tests, so your
development data is never touched.
 
**Results:** backend **101 / 101 passing** (97% statements, 98% lines), frontend **33 / 33 passing**
(91% statements). Per-test names and the full coverage tables are in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).
 
## Screenshots
 
### Sign in and register
![Login page](docs/screenshots/01-login.png)
 
### Events dashboard
Upcoming events shown as ticket stubs, with price, seats left and the Book button.
![Events dashboard](docs/screenshots/02-events.png)
 
### Search and filters
Search by name, venue or code, plus category, price range and date range.
![Search and filters](docs/screenshots/03-search.png)
 
### Booking tickets
The user picks how many tickets (1 up to the seats left) and sees the live total.
![Book tickets modal](docs/screenshots/04-book-modal.png)
 
### My bookings and cancellation
Cancel is offered only for confirmed bookings of events that have not started.
![My bookings](docs/screenshots/05-my-bookings.png)
 
### Admin: manage events
Add, edit and delete events, and add seats.
![Admin events table](docs/screenshots/07-admin.png)
 
![Admin new event form](docs/screenshots/08-admin-new-event.png)
 
### Responsive layout (mobile)
![Mobile view](docs/screenshots/06-mobile.png)
 
## API
 
All routes are under `/api`. Everything except register, login and health requires `Authorization: Bearer <jwt>`.
Errors always look like `{ "error": { "code": "...", "message": "...", "details": [...] } }`.
 
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | `{ name, email, password }` → `{ token, user }` |
| POST | `/auth/login` | public | `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | user | current user |
| GET | `/events` | user | upcoming events, soonest first |
| GET | `/events/search` | user | `q`, `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`, `includePast` |
| GET | `/events/:id` | user | one event |
| POST | `/events` | admin | `{ code, name, venue, category, eventDate, price, seatsAvailable }` |
| PUT | `/events/:id` | admin | partial update of details |
| DELETE | `/events/:id` | admin | blocked while confirmed bookings exist |
| POST | `/events/:id/book` | user | `{ "tickets": 2 }` |
| POST | `/events/:id/add-seats` | admin | `{ "seats": 50 }` |
| GET | `/bookings/me` | user | own bookings with event details and `canCancel` |
| POST | `/bookings/:id/cancel` | owner | returns tickets to the event |
 
Categories: `concert`, `conference`, `sports`, `theatre`, `other`.
 
## Business rules and where they are enforced
 
| Rule | Enforcement | Tests |
|---|---|---|
| Event code is unique (create and update) | `UNIQUE` constraint plus a service pre-check, so the error is clear even under a race (409 `EVENT_CODE_TAKEN`). Codes are upper-cased. | `events.test.ts` |
| Tickets are a whole number ≥ 1 and ≤ seats available; seats unchanged on failure | Zod schema, then a single conditional `UPDATE ... WHERE seats_available >= $n`, all in a transaction | `booking.test.ts`, `schemas.test.ts` |
| Past events cannot be booked | The same `UPDATE` requires `event_date > now()` | `booking.test.ts` |
| Booking record stores user, event, tickets, total, timestamp, status | `bookings` table; `unit_price` is frozen at booking time so later price edits never change old totals | `booking.test.ts` |
| Cancel: owner only, before start, once, seats returned | Row lock (`SELECT ... FOR UPDATE`) in a transaction, then status change and seat refund together | `cancel.test.ts`, `concurrency.test.ts` |
| No overselling under concurrency | Atomic conditional update, verified with 8 parallel requests for 3 seats | `concurrency.test.ts` |
 
### Design decisions
 
- **Deleting an event with bookings:** rejected with `409 EVENT_HAS_BOOKINGS` while any *confirmed* booking exists, so customers never lose tickets silently. Admins cancel and refund first. When only cancelled bookings remain, they are removed together with the event.
- **Seat counts** change only through book, cancel and `add-seats`. `PUT /events/:id` edits details, so seats can never drop below what is already sold.
- **Events endpoints require a token**, as the spec marks them "Protected".
- **Money** is computed in integer cents to avoid floating-point drift (`0.1 × 3`).
- **Login errors** use one message for unknown email and wrong password to prevent account enumeration.
- **Creating an event in the past** is rejected; editing is allowed.
- **Raw SQL with `pg`** rather than an ORM: the atomic seat logic is clearer and easier to test as explicit SQL.
 
## Architecture
 
```
backend/src
  routes/        URL → middleware → controller
  controllers/   HTTP in/out only
  services/      business rules (AuthService, EventService, BookingService)
  repositories/  SQL (UserRepository, EventRepository, BookingRepository)
  db/            Database interface, schema.sql, migrate, seed
  middleware/    auth (JWT, roles), validate (Zod), errorHandler
  validation/    Zod schemas
frontend/src
  api/ context/ components/ pages/ utils/
```
 
Services depend on the `Database` interface (dependency inversion), repositories receive a `Queryable`
(pool or transaction client), and `app.ts` is the single composition root.
 
## My AI Usage
 
**Tool used:** Claude (Anthropic), in the claude.ai chat interface.
 
**How I used it:**
- I gave Claude the assessment document and asked it to explain the requirements and list what had to be built before writing any code.
- Claude proposed the stack (Node, TypeScript, Express, PostgreSQL via Docker, React, Tailwind) and the layered structure (routes → controllers → services → repositories). I chose PostgreSQL through Docker and TypeScript.
- It generated the backend, the SQL schema, the Jest and Supertest tests, the React frontend (including the visual design), the Docker setup and a first version of this README.
- Claude ran both test suites against a real PostgreSQL instance, smoke-tested the API, and captured the screenshots in a headless browser. It fixed two of its own mistakes found by the tests (a SQL syntax error and a wrong floating-point assumption in a unit test).
 
**What I did myself:**
- Set up and ran the whole stack on my own machine (Docker PostgreSQL, backend, frontend) and tested every feature by hand as both a normal user and an admin: register, login, search and filters, booking, cancelling, and adding, editing and deleting events.
- Hit a `password authentication failed` error caused by a local PostgreSQL already using port 5432. I diagnosed it with `docker ps` and `netstat`, moved the Docker container to port 5433 in `docker-compose.yml`, and updated `DATABASE_URL` and `TEST_DATABASE_URL` in `.env`.
- Fixed the test setup so the backend tests read `.env` (adding `import 'dotenv/config'` to the Jest helper files), so they use the corrected database port.
- Ran both test suites locally and checked the results myself (backend and frontend passing).
- Added a new business rule on my own initiative, a limit of 10 tickets per booking. I wrote the tests first and ran them to confirm they failed (4 failing), then implemented the rule in the Zod schema, `BookingService`, and the frontend booking dialog, and confirmed all 106 backend tests pass.
- Reviewed the README and directed changes: screenshots under a heading for each feature, a port note and troubleshooting section, and the exact commands to run the project and the tests.
- Added Docker files (`Dockerfile`, `docker-compose.prod.yml`) and a small server change to serve the React build, to prepare for deploying on AWS EC2. I could not deploy because my AWS credits ran out, so the live deployment was not completed.
- Checked what was staged before committing (no `node_modules` or `.env`), resolved a Git error caused by a missing `docker-compose.yml`, organised the work into commits, and pushed it to GitHub.

- Tested every feature by hand as a user and as an admin; ran both test suites and checked the results; read through the code; the commit history I built and how.


**Reflection:**
AI saved me the most time on the repetitive setup work: the project structure, the SQL schema, the test suite and the frontend pages, which would have taken me far longer to write by hand. Most of the code was drafted by Claude at my request, so my job became running it, checking it and understanding it rather than typing it.

The AI's output still needed checking. The setup did not work on my machine at first: a local PostgreSQL was already using port 5432, so the app failed to connect and I had to diagnose it and move the container to port 5433. The tests also did not pick up my `.env` until I fixed the test helpers. When I added the 10-tickets-per-booking rule, I ran the new tests first and saw them fail before writing the code, which showed me how a failing test confirms what is missing.

What I learned is that AI-written code is only trustworthy once I have run it, read it and tested it myself, and that I must be able to explain the design choices, such as the atomic seat update that prevents overselling. Next time I would build the features in small steps with the tests first from the start, instead of generating most of the project at once, so the commit history would show the test-driven process more clearly.

 
**Full chat history:** exported unedited into [`prompts/`](prompts/).
 
 
