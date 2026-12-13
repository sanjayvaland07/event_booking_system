# Test Report — EventPass (Event Ticket Booking System)

**Generated:** 2026-12-13  
**Total Automated Tests:** **72 / 72 passed** (0 failed, 0 skipped)

---

## Summary

| Suite | Command | Test Files | Tests | Result |
| --- | --- | --- | --- | --- |
| Backend Typecheck | `cd backend && npx tsc --noEmit` | — | — | Passed (`0` errors) |
| Backend Lint | `cd backend && npm run lint` | 44 files | — | Passed (`0` warnings, `0` errors) |
| Backend Unit & Coverage | `cd backend && npm run test:cov` | 8 / 8 passed | **37 / 37 passed** | Passed (`83.78%` stmts) |
| Backend E2E (PostgreSQL) | `cd backend && npm run test:e2e` | 4 / 4 passed | **12 / 12 passed** | Passed |
| Frontend Build & Typecheck | `cd frontend && npm run build` | — | — | Passed (`0` errors) |
| Frontend Lint | `cd frontend && npm run lint` | 39 files | — | Passed (`0` warnings, `0` errors) |
| Frontend Unit & UI Tests | `cd frontend && npm test` | 10 / 10 passed | **23 / 23 passed** | Passed |

---

## 1. Backend Unit Tests & Coverage (`npm run test:cov`)

| Test File | Tests | Status |
| --- | --- | --- |
| `src/app.controller.spec.ts` | 1 | Passed |
| `src/auth/auth.controller.spec.ts` | 3 | Passed |
| `src/auth/auth.service.spec.ts` | 6 | Passed |
| `src/auth/guards/roles.guard.spec.ts` | 4 | Passed |
| `src/events/events.controller.spec.ts` | 1 | Passed |
| `src/events/events.service.spec.ts` | 11 | Passed |
| `src/bookings/bookings.controller.spec.ts` | 1 | Passed |
| `src/bookings/bookings.service.spec.ts` | 10 | Passed |

### Backend Unit Coverage (`@vitest/coverage-v8`)

- **All files:** `83.78%` Stmts | `48.93%` Branch | `61.33%` Funcs | `83.72%` Lines
- **Core Services & Controllers:**
  - `src/auth/auth.controller.ts`: `100%` Stmts | `100%` Lines
  - `src/auth/auth.service.ts`: `90.00%` Stmts | `90.00%` Lines
  - `src/auth/guards/roles.guard.ts`: `100%` Stmts | `100%` Lines
  - `src/events/events.controller.ts`: `100%` Stmts | `100%` Lines
  - `src/events/events.service.ts`: `95.77%` Stmts | `95.77%` Lines
  - `src/bookings/bookings.controller.ts`: `100%` Stmts | `100%` Lines
  - `src/bookings/bookings.service.ts`: `97.14%` Stmts | `97.14%` Lines

---

## 2. Backend End-to-End Tests (`npm run test:e2e`)

Executed against live PostgreSQL (`event_booking_db` with `20261212144051_init` and `20261212224500_db_constraints` migrations applied):

| Test File | Tests | Covered Flows | Status |
| --- | --- | --- | --- |
| `test/app.e2e-spec.ts` | 1 | `/api/test` smoke check | Passed |
| `test/auth.e2e-spec.ts` | 5 | Register (`user`), reject client `role`, `409` case-insensitive duplicate email, `user` & `admin` login, `/api/auth/me` guard | Passed |
| `test/events-bookings.e2e-spec.ts` | 3 | Admin-only CRUD, case-insensitive active `eventCode` uniqueness + code reuse after soft delete, search filters, `seatsAvailable` protection on `PUT`, add-seats, atomic booking, decimal/past/over-capacity rejection, `bookings/me`, owner-only single cancellation, multi-page pagination | Passed |
| `test/security.e2e-spec.ts` | 3 | Helmet headers, CORS headers, per-IP rate limiting (`429` after 10 login attempts via `X-Forwarded-For`) | Passed |

---

## 3. Frontend Unit & UI Tests (`npm test`)

| Test File | Tests | Covered Flows | Status |
| --- | --- | --- | --- |
| `src/app/App.test.tsx` | 3 | `React.lazy` route loading for `/login`, `/register`, `/admin` | Passed |
| `src/features/auth/api/authApi.test.ts` | 4 | `/auth/register`, `/auth/login`, `/auth/me`, error parsing | Passed |
| `src/features/auth/pages/LoginPage.test.tsx` | 2 | Admin login redirect & token persistence, invalid credential error | Passed |
| `src/features/auth/pages/RegisterPage.test.tsx` | 3 | Password match validation, registration redirect, `409` duplicate email | Passed |
| `src/features/events/api/eventsApi.test.ts` | 3 | Paginated upcoming list, search query params, admin CRUD/add-seats | Passed |
| `src/features/events/pages/EventsPage.test.tsx` | 3 | Upcoming events, disabled `Book` when sold-out/started, ticket booking, search filters, pagination | Passed |
| `src/features/events/pages/AdminEventsPage.test.tsx` | 1 | Admin event creation, count refresh, and add-seats flow | Passed |
| `src/features/bookings/api/bookingsApi.test.ts` | 1 | Book tickets, paginated `/bookings/me`, cancel booking | Passed |
| `src/features/bookings/pages/BookingsPage.test.tsx` | 1 | Bookings list, `Event removed` label on deleted events, owner cancel | Passed |
| `src/shared/components/PaginationControls.test.tsx` | 2 | Empty-state hiding, page number & Previous/Next navigation | Passed |
