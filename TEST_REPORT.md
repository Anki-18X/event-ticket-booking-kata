# Test Report — StagePass Event Ticket Booking System

**Date:** 2026-12-11  
**Total Automated Tests:** 34 passed (29 backend integration/unit tests + 5 frontend component tests)  
**Failures:** 0  

---

## 1. Backend Test Suite (`backend/`)

Command: `npm run test:coverage` (`vitest run --coverage`)

- **Test Files:** 4 passed (`tests/auth.test.ts`, `tests/events.test.ts`, `tests/bookings.test.ts`, `tests/edgeCases.test.ts`)
- **Tests:** 29 passed (29 total)
- **Duration:** 826 ms
- **Database Mode:** Isolated temporary file-backed SQLite databases (`node:sqlite` `DatabaseSync` with `PRAGMA foreign_keys = ON`)

### Coverage Summary (`@vitest/coverage-v8`)

| File / Module | % Stmts | % Branch | % Funcs | % Lines |
| --- | ---: | ---: | ---: | ---: |
| **All files** | **93.40** | **83.81** | **98.59** | **93.40** |
| `src/app.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/config/env.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/db/database.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/db/seed.ts` | 94.84 | 85.71 | 100.00 | 94.84 |
| `src/middleware/authMiddleware.ts` | 86.04 | 83.33 | 100.00 | 86.04 |
| `src/middleware/errorMiddleware.ts` | 78.57 | 50.00 | 100.00 | 78.57 |
| `src/repositories/userRepository.ts` | 94.73 | 85.71 | 100.00 | 94.73 |
| `src/repositories/eventRepository.ts` | 91.89 | 84.61 | 91.66 | 91.89 |
| `src/repositories/bookingRepository.ts` | 95.55 | 80.00 | 100.00 | 95.55 |
| `src/routes/authRoutes.ts` | 100.00 | 77.77 | 100.00 | 100.00 |
| `src/routes/eventRoutes.ts` | 97.56 | 84.21 | 100.00 | 97.56 |
| `src/routes/bookingRoutes.ts` | 92.59 | 80.00 | 100.00 | 92.59 |
| `src/services/authService.ts` | 100.00 | 89.47 | 100.00 | 100.00 |
| `src/services/eventService.ts` | 91.24 | 82.69 | 100.00 | 91.24 |
| `src/services/bookingService.ts` | 87.87 | 80.64 | 100.00 | 87.87 |
| `src/types/index.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/utils/validation.ts` | 89.28 | 84.00 | 100.00 | 89.28 |

### Verified Backend Behaviors
- User registration with bcrypt password hashing, normalized lowercase email deduplication (`409`), validation (`400`), and non-escalatable `user` role assignment.
- JWT authentication (`401` on missing/malformed/tampered tokens) and RBAC admin guards (`403` for non-admin mutations).
- Event CRUD, unique `eventCode` enforcement (case-insensitive) on both create and update, chronological upcoming event listing, and search filtering (name, venue, category, date range, price range).
- Transactional ticket booking enforcing positive integer ticket counts, seat limits, past-event rejection, and price snapshot persistence.
- Admin seat replenishment (`POST /api/events/:id/add-seats`).
- Single-owner pre-event booking cancellation restoring seats atomically and rejecting double cancellation.

---

## 2. Frontend Test Suite (`frontend/`)

Command: `npm test` (`vitest run`)

- **Test Files:** 1 passed (`src/tests/app.test.tsx`)
- **Tests:** 5 passed (5 total)
- **Duration:** 1.11 s

### Verified Frontend Behaviors
- Unauthenticated login view and user registration workflow.
- Upcoming events dashboard rendering, disabled `Sold Out` / `Event Started` buttons, and interactive booking modal ticket calculation.
- `My Bookings` listing with conditional `Cancel Booking` actions.
- Admin Console event creation form and role-gated access.
- Search and category filtering query construction.

---

## 3. End-to-End Browser Verification

Verified live against Express API (`http://localhost:4000`) and Vite SPA (`http://localhost:5173`) with 0 console errors and 0 failed network requests across customer login, ticket booking, booking cancellation with seat restoration, sign-out, and admin console management.
