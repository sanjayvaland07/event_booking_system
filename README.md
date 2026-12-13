# EventPass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **NestJS**, **TypeScript**, **Prisma 7**, **PostgreSQL**, **React**, **Vite**, and **Tailwind CSS**, following **Test-Driven Development (TDD)** practices.

Attendees can register, sign in, browse and search upcoming events, book tickets atomically, and cancel confirmed bookings before an event starts. Administrators can sign in to create, update, and soft-delete events, and add available seats without overwriting live bookings.

---

## Tech Stack

- **Backend:** NestJS 12, TypeScript, Prisma ORM 7 (`@prisma/adapter-pg`), PostgreSQL 17, Passport JWT, `bcryptjs`, `class-validator`
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7, Lucide Icons, `React.lazy` code-splitting
- **Testing & Quality:** Vitest, Supertest, React Testing Library, `oxlint`, TypeScript strict mode (`tsc --noEmit`)
- **Infrastructure:** Docker Compose (PostgreSQL 17 Alpine)

---

## Project Structure

```text
Event_ticket_booking/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   │   ├── 20261212144051_init/migration.sql
│   │   │   └── 20261212224500_db_constraints/migration.sql
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── auth/         # Register, login (user + admin), JWT strategy, guards & decorators
│   │   ├── events/       # Event CRUD, upcoming search, add-seats, soft delete
│   │   ├── bookings/     # Atomic CTE ticket booking, booking history, atomic cancellation
│   │   └── prisma/       # Global PrismaService using @prisma/adapter-pg
│   ├── test/             # End-to-end (e2e) test suites against PostgreSQL
│   ├── docker-compose.yml
│   └── prisma.config.ts
├── frontend/
│   └── src/
│       ├── app/          # App router with React.lazy + Suspense & route guards
│       ├── features/
│       │   ├── auth/     # Login, Register, AuthContext, AuthLayout
│       │   ├── events/   # Upcoming events, search/filter bar, admin event management
│       │   └── bookings/ # Ticket booking modal, My Bookings, cancellation
│       └── shared/       # API client, Navbar, PageLoader, currency & date formatters
└── README.md
```

---

## Local Setup & Run Instructions

### Prerequisites
- **Node.js** (v22+) and **npm**
- **Docker Desktop** (for running PostgreSQL via Docker Compose), or a local PostgreSQL 17 instance

### 1. Start PostgreSQL with Docker
```powershell
cd backend
docker compose up -d
```
If `event_booking_db` does not exist yet in the container, create it once:
```powershell
docker exec -it event_ticket_booking_postgres psql -U root -c "CREATE DATABASE event_booking_db;"
```

### 2. Configure Backend Environment
Copy `backend/.env.example` to `backend/.env` and verify the values:
```env
PORT=4000
DATABASE_URL="postgresql://root:admin%40123@localhost:5432/event_booking_db"
JWT_SECRET="dev-event-ticket-booking-jwt-secret-change-in-production"
JWT_EXPIRES_IN="1d"
ADMIN_NAME="System Admin"
ADMIN_EMAIL="admin@eventpass.com"
ADMIN_PASSWORD="Admin@1234"
```
> Note: `@` inside the password (`admin@123`) is URL-encoded as `%40` in `DATABASE_URL`.

### 3. Install Backend Dependencies, Migrate & Seed Admin
```powershell
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```
Default seeded admin account:
- **Email:** `admin@eventpass.com`
- **Password:** `Admin@1234`

### 4. Start the Backend API
```powershell
cd backend
npm run start:dev
```
The API runs at `http://localhost:4000/api`.

### 5. Start the Frontend SPA
*(Optional: copy `frontend/.env.example` to `frontend/.env` if overriding `VITE_API_BASE_URL`; by default Vite proxies `/api` to `http://localhost:4000`.)*
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## API Endpoints

### Auth
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new attendee (`role: "user"`) and return JWT |
| `POST` | `/api/auth/login` | Public | Log in as `user` or `admin` and return JWT |
| `GET` | `/api/auth/me` | Protected | Return the authenticated user profile |

### Events (Protected)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events` | Admin | Create an event (`eventCode` unique ignoring case among non-deleted events) |
| `GET` | `/api/events` | Authenticated | List upcoming non-deleted events ordered by `startsAt` |
| `GET` | `/api/events/search` | Authenticated | Search upcoming events by `name`, `venue`, `category`, `fromDate`, `toDate`, `minPrice`, `maxPrice` |
| `PUT` | `/api/events/:id` | Admin | Update event metadata and price (never overwrites `seatsAvailable`) |
| `DELETE` | `/api/events/:id` | Admin | Soft-delete event (`deleted_at = now()`) preserving booking history |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically add whole-number seats (`seats >= 1`) |

### Bookings (Protected)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/:id/book` | Authenticated | Atomically reserve seats and create booking with price snapshot |
| `GET` | `/api/bookings/me` | Authenticated | View logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Atomically cancel confirmed booking before start and restore seats |

---

## Business Rules Enforced
- **Unique Event Code:** Case-insensitive unique index on active events (`WHERE deleted_at IS NULL`); API returns `409 Conflict` on duplicates. Deleted event codes can be reused.
- **Whole-Number Positive Tickets:** Decimals, `0`, and negative counts are rejected by both DTO validation (`400`) and PostgreSQL `CHECK` constraints (`tickets >= 1`).
- **Concurrency-Safe Atomic Booking:** Booking uses a single PostgreSQL CTE (`UPDATE events ... WHERE seats_available >= $3 AND starts_at > now() AND deleted_at IS NULL` + `INSERT INTO bookings ...`) so two users cannot buy the last seat.
- **Price Snapshot:** Bookings store `unit_price` and `total_price = unit_price * tickets` at booking time so later price edits do not alter past bookings.
- **Safe Cancellation:** Only the booking owner can cancel a `confirmed` booking before `starts_at`, and cancelling twice is rejected.
- **Soft Delete Integrity:** Deleted events remain visible inside existing booking records labeled **`Event removed`** on the frontend.

---

## Screenshots

### Login & Registration
![Login and Registration](docs/screenshots/auth.png)

### Upcoming Events & Search
![Upcoming Events and Search](docs/screenshots/events.png)

### Ticket Booking Modal
![Ticket Booking Modal](docs/screenshots/book-modal.png)

### My Bookings & Cancellation
![My Bookings and Cancellation](docs/screenshots/bookings.png)

### Admin Event Management Console
![Admin Event Management Console](docs/screenshots/admin-events.png)

---

## Test Report

See the full report in [TEST_REPORT.md](TEST_REPORT.md). All automated tests, type checks, builds, and linters pass across both backend and frontend:

| Suite | Command | Result |
| --- | --- | --- |
| Backend Typecheck | `cd backend && npx tsc --noEmit` | Passed (`0` errors) |
| Backend Lint | `cd backend && npm run lint` | Passed (`0` warnings, `0` errors across 44 files) |
| Backend Unit Tests | `cd backend && npm test` | **8/8 files passed, 37/37 tests passed** |
| Backend E2E Tests (Live PostgreSQL) | `cd backend && npm run test:e2e` | **4/4 files passed, 12/12 tests passed** |
| Frontend Typecheck & Build | `cd frontend && npm run build` | Passed (`0` errors, route chunks split) |
| Frontend Lint | `cd frontend && npm run lint` | Passed (`0` warnings, `0` errors across 39 files) |
| Frontend Unit & UI Tests | `cd frontend && npm test` | **10/10 files passed, 23/23 tests passed** |

**Total Automated Tests:** **72/72 passed** (`49` backend + `23` frontend).

---

## My AI Usage

### Which AI Tools I Used
- **Google Antigravity (Gemini):** Used inside the IDE as an interactive coding and architecture assistant throughout the project.

### How I Used Them
- **Environment & Infrastructure Setup:** Generated `backend/docker-compose.yml` for PostgreSQL 17, configured `backend/prisma.config.ts` for Prisma 7, and set up `backend/prisma/seed.ts`.
- **TDD Workflow & Test Generation:** Wrote failing unit and end-to-end test suites first (`auth`, `events`, `bookings`, and frontend `authApi`, `eventsApi`, `bookingsApi`, and page tests) following the Red → Green → Refactor cycle before implementing services, controllers, and React pages.
- **Backend & Frontend Implementation:** Generated boilerplate and refined core logic for NestJS DTO validation, Passport JWT strategy, role-based guards, atomic PostgreSQL CTE queries for booking and cancellation, and a feature-based React + Tailwind SPA with `React.lazy` route code-splitting.
- **Debugging & Verification:** Diagnosed Prisma 7 configuration requirements, TypeScript `nodenext` module resolution for `supertest/types`, React `useEffect` ordering in mocked tests, and PostgreSQL constraint verification.

### Reflection on How AI Impacted My Workflow
Using an AI assistant significantly accelerated repetitive scaffolding (DTOs, guards, test fixtures, Tailwind layouts) and made strict TDD practical within a short timeframe because test cases could be drafted rapidly alongside edge-case checks. At the same time, reviewing every generated query, database constraint, and test run was essential — catching details such as URL-encoding `@` in `DATABASE_URL`, preventing `PUT /events/:id` from overwriting `seatsAvailable`, keeping missing-user login checks timing-safe, and verifying all behavior directly against the live PostgreSQL container.
