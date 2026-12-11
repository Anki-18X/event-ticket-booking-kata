# UtsavPass — Event Ticket Booking System (TDD Kata)

A full-stack **Event Ticket Booking System** built from scratch using strict **Test-Driven Development (Red → Green → Refactor)**, clean layered architecture (SOLID principles), JWT authentication with role-based access control (RBAC), persistent file-backed SQLite storage, and a responsive React + Tailwind CSS single-page application.

---

## Key Features & Business Rules

### Backend RESTful API (`backend/`)
- **Technology**: Node.js, TypeScript, Express 5, SQLite (`node:sqlite` file-backed database), `bcryptjs`, `jsonwebtoken`.
- **Authentication & RBAC**:
  - `POST /api/auth/register` — Registers a customer account with hashed password (`bcryptjs`) and issues a JWT.
  - `POST /api/auth/login` — Authenticates email/password and returns a signed JWT.
  - Protected routes validate Bearer JWTs (`401` on missing/invalid tokens) and enforce `admin` role checks (`403` for regular users).
- **Events (`POST/GET/PUT/DELETE /api/events`)**:
  - `GET /api/events` — Lists all upcoming events ordered chronologically.
  - `GET /api/events/search` — Filters events by `name`, `venue`, `category`, `startDate`/`endDate`, and `minPrice`/`maxPrice`.
  - `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id` *(Admin only)* — Full CRUD with **case-insensitive unique event code** enforcement (`409 Conflict`).
- **Bookings & Seat Inventory**:
  - `POST /api/events/:id/book` — Atomically books whole-number ticket counts (`>= 1` and `<= seatsAvailable`) for upcoming events, calculates and freezes `totalPrice` at booking time, stores status `'confirmed'`, and decrements `seatsAvailable`.
  - `POST /api/events/:id/add-seats` *(Admin only)* — Adds seats to an event (`{ "seats": 50 }`).
  - `GET /api/bookings/me` — Returns the logged-in user's bookings with joined event metadata.
  - `POST /api/bookings/:id/cancel` — Atomically cancels a booking (only by the owner, only before event start, and never twice) and returns tickets to `seatsAvailable`.

### Frontend SPA (`frontend/`)
- **Technology**: React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons.
- **Capabilities**:
  - Sign In / Create Account forms + one-click **Demo Customer** and **Demo Admin** login buttons.
  - **Upcoming Events Dashboard** with multi-criteria Search & Filter bar.
  - **Interactive Booking Modal** with quantity stepper, live total price calculation, and automatic **Sold Out** / **Event Started** disabled button states.
  - **My Bookings** page displaying ticket totals, status badges, and conditional **Cancel Booking** actions.
  - **Admin Console** (admin-only) to create, edit, delete events, and replenish seats.

---

## Architecture

The backend follows a clean, SOLID-aligned layered structure:

```text
backend/
├── src/
│   ├── config/          # Environment configuration
│   ├── db/              # SQLite schema initialization & idempotent seed script
│   ├── middleware/      # JWT authentication, Admin RBAC, centralized error handler
│   ├── repositories/    # SQLite data-access layer (User, Event, Booking)
│   ├── routes/          # Express routers (Auth, Events, Bookings)
│   ├── services/        # Pure domain logic & business-rule enforcement
│   ├── types/           # Domain models & HTTP AppError hierarchy
│   ├── utils/           # Shared validation & currency helpers
│   ├── app.ts           # Dependency-injected Express app factory
│   └── server.ts        # Production/dev server bootstrap
└── tests/               # Supertest integration & edge-case tests
```

---

## Local Setup & Running Instructions

### Prerequisites
- **Node.js** v22.5+ (or v24/v26 LTS — built-in `node:sqlite` support)
- **npm** 10+

### 1. Clone the repository
```bash
git clone https://github.com/Anki-18X/event-ticket-booking-kata.git
cd event-ticket-booking-kata
```

### Quick Start (Single Command from Root / VS Code)
```bash
npm run setup   # Copies .env files and installs dependencies for backend & frontend
npm run dev     # Starts both backend (http://localhost:4000) and frontend (http://localhost:5173)
```
*(In VS Code, you can also run **Terminal → Run Task → Start StagePass (Backend + Frontend)**.)*

### 2. Backend Setup (Manual)
```bash
cd backend
cp .env.example .env
npm install
npm run seed      # Optional: pre-seeds demo accounts and 6 sample events
npm run dev       # Starts API on http://localhost:4000
```

### 3. Frontend Setup
Open a second terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev       # Starts Vite SPA on http://localhost:5173
```

### Demo Credentials
| Role | Email | Password |
| --- | --- | --- |
| **Customer** | `user@eventbook.com` | `User@123` |
| **Admin** | `admin@eventbook.com` | `Admin@123` |

---

## One-Click Cloud Deployment (Render)
This repository includes a [`render.yaml`](./render.yaml) Blueprint that serves both the compiled React SPA and the Express + SQLite API from a single URL:
1. Sign in to [Render](https://dashboard.render.com/) with your GitHub account.
2. Click **New + → Blueprint** and select `Anki-18X/event-ticket-booking-kata`.
3. Click **Apply** — Render installs dependencies, builds both apps, configures `JWT_SECRET`, and exposes your public HTTPS URL.

---

## Running Tests & Coverage

### Backend Tests
```bash
cd backend
npm test              # Runs all 29 integration & unit tests
npm run test:coverage # Runs tests with V8 coverage report (93.4% statement/line coverage)
```

### Frontend Tests & Build
```bash
cd frontend
npm test              # Runs React Testing Library component tests (5 tests)
npm run build         # Type-checks and builds production bundle
```

Full test output and coverage breakdown are documented in [TEST_REPORT.md](./TEST_REPORT.md).

---

## Screenshots

### 1. Login & Registration (with Demo Access)
![Login Screen](./docs/screenshots/01-login.png)

### 2. Upcoming Events Dashboard & Search/Filter
![Upcoming Events Dashboard](./docs/screenshots/02-dashboard.png)

### 3. Ticket Booking Modal
![Booking Modal](./docs/screenshots/03-booking-modal.png)

### 4. My Bookings & Cancellation
![My Bookings Page](./docs/screenshots/04-my-bookings.png)

### 5. Admin Console (Event Management & Seat Replenishment)
![Admin Console](./docs/screenshots/05-admin-console.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)**: Used as the primary AI engineering pair programmer throughout the kata.

### How I Used AI
1. **Architecture & API Planning**: Brainstormed the layered repository/service/route architecture, SQLite transaction boundaries (`BEGIN IMMEDIATE`), and REST contract matching every kata business rule.
2. **TDD Red-Green-Refactor Execution**: Generated failing integration test suites first (`tests/auth.test.ts`, `tests/events.test.ts`, `tests/bookings.test.ts`, and `frontend/src/tests/app.test.tsx`), verified each `[RED]` failure run, implemented minimal passing production code (`[GREEN]`), and extracted shared validation/formatting utilities (`[REFACTOR]`).
3. **UI Scaffolding & Styling**: Built responsive React + Tailwind CSS components (`AuthPage`, `DashboardPage`, `BookingModal`, `MyBookingsPage`, `AdminPage`) and verified them against a live running server using automated browser QA.
4. **Documentation**: Drafted the setup guide, test report summary, and commit history with `Co-authored-by:` trailers.

### Reflection on AI Impact
Using an AI assistant in strict Red-Green-Refactor cycles accelerated boilerplate creation and allowed thorough edge-case test coverage (such as price snapshots after admin price updates, case-insensitive event code uniqueness, and single-owner pre-event cancellation). At the same time, careful review and live verification remained essential—for example, catching a Node 26 `localStorage` test environment quirk in jsdom, fixing ambiguous React Testing Library button selectors, and verifying the Vite `/api` proxy end-to-end against the real backend. Full, unedited session logs are preserved in the [`prompts/`](./prompts) directory.
