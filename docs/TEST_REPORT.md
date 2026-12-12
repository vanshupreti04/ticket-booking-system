# Test report

Generated on 2026-12-11 by running both suites against a real PostgreSQL 16 database (`ticketing_test`).

| Suite | Command | Result |
|---|---|---|
| Backend (Jest + Supertest) | `cd backend && npm run test:coverage` | **101 / 101 passed**, 9 suites |
| Frontend (Vitest + Testing Library) | `cd frontend && npm run test:coverage` | **33 / 33 passed**, 6 files |

Backend coverage: **97.08% statements, 98% lines, 100% functions, 76.15% branches**.
Frontend coverage: **91.09% statements, 88.69% branches**.

The backend integration tests exercise the real HTTP layer and database (no mocks), including a concurrency
test that fires 8 simultaneous bookings at 3 seats and asserts exactly 3 succeed.

## Backend: individual tests

```text
PASS tests/integration/search.test.ts
  GET /api/events/search
    ✓ returns all upcoming events with no filters (past events excluded) (124 ms)
    ✓ can include past events when asked (41 ms)
    ✓ filters by name (case-insensitive, partial) (37 ms)
    ✓ filters by venue (39 ms)
    ✓ filters by category (33 ms)
    ✓ filters by price range (41 ms)
    ✓ filters by date range (34 ms)
    ✓ free-text q matches name, venue or code (34 ms)
    ✓ combines filters with AND (32 ms)
    ✓ treats % and _ literally (no wildcard injection) (40 ms)
    ✓ is safe against SQL injection attempts (34 ms)
    ✓ rejects invalid filters {"minPrice":"500","maxPrice":"100"} with 400 (31 ms)
    ✓ rejects invalid filters {"from":"2030-02-01","to":"2030-01-01"} with 400 (31 ms)
    ✓ rejects invalid filters {"category":"party"} with 400 (37 ms)
    ✓ rejects invalid filters {"minPrice":"abc"} with 400 (30 ms)
PASS tests/integration/events.test.ts
  POST /api/events
    ✓ lets an admin create an event (code upper-cased, id generated) (61 ms)
    ✓ forbids normal users (403) and anonymous callers (401) (13 ms)
    ✓ rejects a duplicate event code with a clear 409 error (14 ms)
    ✓ rejects events dated in the past (11 ms)
    ✓ validates payload {"price":-5} (13 ms)
    ✓ validates payload {"seatsAvailable":-1} (11 ms)
    ✓ validates payload {"category":"party"} (12 ms)
    ✓ validates payload {"name":""} (15 ms)
  GET /api/events
    ✓ lists only upcoming events, soonest first (29 ms)
  GET /api/events/:id
    ✓ returns one event, 404 for unknown and malformed ids (19 ms)
  PUT /api/events/:id
    ✓ updates only the provided fields (16 ms)
    ✓ allows an event to keep its own code (16 ms)
    ✓ rejects changing the code to one used by another event (24 ms)
    ✓ returns 404 for a missing event, 400 for an empty body, 403 for non-admins (25 ms)
  DELETE /api/events/:id
    ✓ deletes an event with no confirmed bookings (18 ms)
    ✓ refuses to delete an event that still has confirmed bookings (24 ms)
    ✓ deletes once every booking has been cancelled (33 ms)
    ✓ 404s for a missing event and 403s for non-admins (22 ms)
PASS tests/integration/booking.test.ts
  POST /api/events/:id/book
    ✓ books tickets, stores the booking and reduces seats (69 ms)
    ✓ allows booking every remaining seat, after which the event is sold out (39 ms)
    ✓ rejects tickets=0 and leaves seats unchanged (26 ms)
    ✓ rejects tickets=-2 and leaves seats unchanged (22 ms)
    ✓ rejects tickets=1.5 and leaves seats unchanged (27 ms)
    ✓ rejects tickets="3" and leaves seats unchanged (36 ms)
    ✓ rejects tickets=null and leaves seats unchanged (21 ms)
    ✓ rejects a missing tickets field (20 ms)
    ✓ rejects more tickets than seats available, naming how many are left (30 ms)
    ✓ refuses to book an event that has already started (28 ms)
    ✓ 404s for unknown events and 401s without a token (28 ms)
    ✓ keeps the old price on existing bookings when the event price changes later (41 ms)
  POST /api/events/:id/add-seats
    ✓ lets an admin add seats (26 ms)
    ✓ makes a sold-out event bookable again (39 ms)
    ✓ rejects seats=0 (28 ms)
    ✓ rejects seats=-5 (26 ms)
    ✓ rejects seats=2.5 (26 ms)
    ✓ rejects seats="10" (20 ms)
    ✓ rejects seats=undefined (26 ms)
    ✓ is admin only and 404s for unknown events (30 ms)
  GET /api/bookings/me
    ✓ lists only the caller's bookings, newest first, with event details (43 ms)
    ✓ requires authentication (19 ms)
    ✓ flags canCancel=false for started events (25 ms)
PASS tests/integration/cancel.test.ts
  POST /api/bookings/:id/cancel
    ✓ cancels the booking and returns its tickets to the seats available (263 ms)
    ✓ cannot be cancelled twice, and seats are only returned once (30 ms)
    ✓ only the owner may cancel (other users and admins get 403) (32 ms)
    ✓ cannot cancel once the event has started (25 ms)
    ✓ 404s for unknown and malformed booking ids, 401s without a token (33 ms)
    ✓ lets the freed seats be booked by someone else (45 ms)
PASS tests/integration/auth.test.ts
  POST /api/auth/register
    ✓ creates a user with role "user" and returns a token without the password hash (50 ms)
    ✓ ignores an attempt to self-assign the admin role (12 ms)
    ✓ rejects a duplicate email with 409 (23 ms)
    ✓ rejects invalid payload 0 (11 ms)
    ✓ rejects invalid payload 1 (9 ms)
    ✓ rejects invalid payload 2 (9 ms)
  POST /api/auth/login
    ✓ logs in with correct credentials (17 ms)
    ✓ gives the same 401 for a wrong password and an unknown email (16 ms)
    ✓ rejects a missing password with 400 (9 ms)
  token protection
    ✓ rejects requests without a token (11 ms)
    ✓ rejects a garbage token (11 ms)
    ✓ GET /api/auth/me returns the current user (16 ms)
  misc
    ✓ health check is public (10 ms)
    ✓ unknown routes return a JSON 404 (10 ms)
    ✓ malformed JSON returns 400 (11 ms)
PASS tests/unit/money.test.ts
  money utils
    ✓ multiplies price by tickets without floating point drift (1 ms)
    ✓ converts to cents with rounding
    ✓ detects more than two decimal places
PASS tests/integration/concurrency.test.ts
  concurrency safety
    ✓ never oversells: 8 simultaneous single-ticket bookings for 3 seats yield exactly 3 successes (136 ms)
    ✓ double-clicking Cancel returns the seats exactly once (41 ms)
PASS tests/unit/schemas.test.ts
  validation schemas
    bookTicketsSchema
      ✓ accepts 1
      ✓ accepts 2
      ✓ accepts 50
      ✓ rejects 0
      ✓ rejects -1
      ✓ rejects 1.5
      ✓ rejects "2"
      ✓ rejects null
      ✓ rejects undefined
    addSeatsSchema
      ✓ accepts positive whole numbers only
    createEventSchema
      ✓ normalises the code to upper case and parses the date (1 ms)
      ✓ rejects bad category, negative price, 3-decimal price and negative seats
    updateEventSchema
      ✓ requires at least one field
    registerSchema
      ✓ lower-cases the email and enforces password length
    searchEventsSchema
      ✓ parses numeric and date filters from query strings (1 ms)
      ✓ rejects inverted ranges and bad values (2 ms)
PASS tests/unit/token.test.ts
  JWT helpers
    ✓ round-trips id and role (1 ms)
    ✓ rejects a token signed with another secret (9 ms)
    ✓ rejects a token with an unknown role (1 ms)
```

## Backend: coverage

```text
-----------------------|---------|----------|---------|---------|-------------------
File                   | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-----------------------|---------|----------|---------|---------|-------------------
All files              |   97.08 |    76.15 |     100 |      98 |                   
 src                   |     100 |      100 |     100 |     100 |                   
  app.ts               |     100 |      100 |     100 |     100 |                   
  types.ts             |     100 |      100 |     100 |     100 |                   
 src/config            |     100 |       50 |     100 |     100 |                   
  index.ts             |     100 |       50 |     100 |     100 | 7-14              
 src/controllers       |     100 |      100 |     100 |     100 |                   
  authController.ts    |     100 |      100 |     100 |     100 |                   
  bookingController.ts |     100 |      100 |     100 |     100 |                   
  eventController.ts   |     100 |      100 |     100 |     100 |                   
 src/db                |     100 |      100 |     100 |     100 |                   
  database.ts          |     100 |      100 |     100 |     100 |                   
 src/errors            |     100 |       25 |     100 |     100 |                   
  AppError.ts          |     100 |       25 |     100 |     100 | 27-39             
 src/middleware        |   93.75 |    66.66 |     100 |   95.34 |                   
  auth.ts              |   94.44 |       60 |     100 |     100 | 23,35             
  errorHandler.ts      |   83.33 |      100 |     100 |   83.33 | 19-20             
  validate.ts          |     100 |     62.5 |     100 |     100 | 9,12-26           
 src/repositories      |     100 |    86.11 |     100 |     100 |                   
  bookingRepository.ts |     100 |    85.71 |     100 |     100 | 79                
  eventRepository.ts   |     100 |       88 |     100 |     100 | 84-88,111         
  userRepository.ts    |     100 |       75 |     100 |     100 | 43                
 src/routes            |     100 |      100 |     100 |     100 |                   
  index.ts             |     100 |      100 |     100 |     100 |                   
 src/services          |   92.37 |    81.57 |     100 |   95.09 |                   
  authService.ts       |   87.87 |    83.33 |     100 |   93.33 | 34-35             
  bookingService.ts    |   97.56 |     90.9 |     100 |   97.22 | 17                
  eventService.ts      |    90.9 |    73.33 |     100 |   94.44 | 28-29             
 src/utils             |      95 |       20 |     100 |   93.33 |                   
  asyncHandler.ts      |     100 |      100 |     100 |     100 |                   
  money.ts             |     100 |      100 |     100 |     100 |                   
  pgErrors.ts          |   83.33 |       20 |     100 |      80 | 7                 
 src/validation        |     100 |      100 |     100 |     100 |                   
  schemas.ts           |     100 |      100 |     100 |     100 |                   
-----------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 97.08% ( 433/446 )
Branches     : 76.15% ( 99/130 )
Functions    : 100% ( 112/112 )
Lines        : 98% ( 392/400 )
================================================================================
Test Suites: 9 passed, 9 total
Tests:       101 passed, 101 total
Snapshots:   0 total
Time:        3.911 s, estimated 4 s
Ran all test suites.
```

## Frontend: individual tests

```text
✓ src/pages/__tests__/pages.test.tsx > EventsPage > lists events and re-queries the API (debounced) when searching 799ms
 ✓ src/pages/__tests__/pages.test.tsx > EventsPage > shows an empty state when nothing matches 314ms
 ✓ src/pages/__tests__/pages.test.tsx > EventsPage > opens the booking modal from a card 366ms
 ✓ src/pages/__tests__/pages.test.tsx > EventsPage > shows a load error 319ms
 ✓ src/pages/__tests__/pages.test.tsx > BookingsPage > offers Cancel only on cancellable bookings and stamps cancelled ones VOID
 ✓ src/pages/__tests__/pages.test.tsx > BookingsPage > cancels after confirmation and reloads
 ✓ src/pages/__tests__/pages.test.tsx > BookingsPage > shows the empty state
 ✓ src/pages/__tests__/pages.test.tsx > AdminPage > lists events including past ones, and deletes after confirmation
 ✓ src/pages/__tests__/pages.test.tsx > AdminPage > surfaces the API error (e.g. event has bookings) inside the delete dialog
 ✓ src/pages/__tests__/pages.test.tsx > AdminPage > creates an event from the form 336ms
 ✓ src/pages/__tests__/pages.test.tsx > AdminPage > adds seats to an event
 ✓ src/pages/__tests__/pages.test.tsx > AuthPage > logs in with the entered credentials
 ✓ src/pages/__tests__/pages.test.tsx > AuthPage > shows the server error on a failed login
 ✓ src/pages/__tests__/pages.test.tsx > AuthPage > registers with name, email and password
 ✓ src/components/__tests__/BookModal.test.tsx > BookModal > lets the user pick between 1 and the seats left, updating the total
 ✓ src/components/__tests__/BookModal.test.tsx > BookModal > books the chosen quantity and closes
 ✓ src/components/__tests__/BookModal.test.tsx > BookModal > shows the server error and stays open when booking fails
 ✓ src/api/__tests__/client.test.ts > toQuery > skips empty values and encodes the rest
 ✓ src/api/__tests__/client.test.ts > api client > sends the bearer token and unwraps responses
 ✓ src/api/__tests__/client.test.ts > api client > turns API error payloads into ApiError with the server message
 ✓ src/api/__tests__/client.test.ts > api client > reports network failures clearly
 ✓ src/api/__tests__/client.test.ts > api client > handles 204 No Content
 ✓ src/components/__tests__/TicketCard.test.tsx > TicketCard > enables the Book button for an upcoming event with seats and calls onBook
 ✓ src/components/__tests__/TicketCard.test.tsx > TicketCard > disables the button and shows SOLD OUT when no seats remain
 ✓ src/components/__tests__/TicketCard.test.tsx > TicketCard > disables the button once the event has started
 ✓ src/components/__tests__/TicketCard.test.tsx > TicketCard > warns when only a few seats are left
 ✓ src/components/__tests__/ProtectedRoute.test.tsx > ProtectedRoute > sends anonymous visitors to login
 ✓ src/components/__tests__/ProtectedRoute.test.tsx > ProtectedRoute > renders children for a signed-in user
 ✓ src/components/__tests__/ProtectedRoute.test.tsx > ProtectedRoute > keeps non-admins out of admin pages
 ✓ src/components/__tests__/ProtectedRoute.test.tsx > ProtectedRoute > lets admins into admin pages
 ✓ src/utils/__tests__/format.test.ts > format utils > formats prices in INR and shows Free for 0
 ✓ src/utils/__tests__/format.test.ts > format utils > detects whether an event has started
 ✓ src/utils/__tests__/format.test.ts > format utils > round-trips datetime-local values
 Test Files  6 passed (6)
      Tests  33 passed (33)
```

## Frontend: coverage

```text
% Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   91.09 |    88.69 |   72.52 |   91.09 |                   
 src               |       0 |        0 |       0 |       0 |                   
  App.tsx          |       0 |        0 |       0 |       0 | 1-26              
 src/api           |   92.42 |    90.62 |   52.63 |   92.42 |                   
  client.ts        |    92.3 |    90.62 |   52.63 |    92.3 | 60,62,69,72,78    
  types.ts         |     100 |      100 |     100 |     100 |                   
 src/api/__tests__ |     100 |      100 |     100 |     100 |                   
  client.test.ts   |     100 |      100 |     100 |     100 |                   
 src/components    |    90.6 |     77.1 |      70 |    90.6 |                   
  ...eatsModal.tsx |   97.05 |    83.33 |     100 |   97.05 | 26                
  BookModal.tsx    |     100 |    83.33 |      75 |     100 | 29,33             
  ...irmDialog.tsx |     100 |    85.71 |     100 |     100 | 25                
  ErrorNote.tsx    |     100 |      100 |     100 |     100 |                   
  ...FormModal.tsx |   98.33 |    36.84 |     100 |   98.33 | 43                
  Modal.tsx        |     100 |    83.33 |     100 |     100 | 8                 
  Navbar.tsx       |       0 |        0 |       0 |       0 | 1-37              
  ...ctedRoute.tsx |     100 |    85.71 |     100 |     100 | 11                
  ...chFilters.tsx |     100 |      100 |      30 |     100 |                   
  TicketCard.tsx   |     100 |      100 |     100 |     100 |                   
 ...ents/__tests__ |     100 |      100 |     100 |     100 |                   
  ...odal.test.tsx |     100 |      100 |     100 |     100 |                   
  ...oute.test.tsx |     100 |      100 |     100 |     100 |                   
  ...Card.test.tsx |     100 |      100 |     100 |     100 |                   
 src/context       |   46.96 |    83.33 |      50 |   46.96 |                   
  AuthContext.tsx  |   10.25 |      100 |       0 |   10.25 | 16-51,54-57       
  ToastContext.tsx |     100 |    83.33 |     100 |     100 | 26                
 src/pages         |   98.25 |    90.52 |   81.81 |   98.25 |                   
  AdminPage.tsx    |   97.22 |    88.46 |      80 |   97.22 | 29-30             
  AuthPage.tsx     |     100 |       90 |     100 |     100 | 16-18,29          
  BookingsPage.tsx |   96.72 |    94.73 |     100 |   96.72 | 20-21             
  EventsPage.tsx   |     100 |       90 |   33.33 |     100 | 21,48             
 ...ages/__tests__ |     100 |      100 |     100 |     100 |                   
  pages.test.tsx   |     100 |      100 |     100 |     100 |                   
 src/utils         |     100 |      100 |     100 |     100 |                   
  format.ts        |     100 |      100 |     100 |     100 |                   
 ...tils/__tests__ |     100 |      100 |     100 |     100 |                   
  format.test.ts   |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```
