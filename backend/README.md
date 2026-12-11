# Event Management System — Backend

The backend for the Event Management System lives in this directory. The project is a modular TypeScript/Express API using PostgreSQL and Prisma. It exposes the requested authentication, event, booking and admin endpoints with shared validation, authorization, error responses, OpenAPI documentation and tests.

The existing Create Event vertical slice was retained and extended. All other endpoints are separated into routes, controllers, services and repositories; booking seat changes are performed transactionally.

## Requirements and installation

- Node.js LTS and npm
- PostgreSQL (local or hosted)

From `Event Management System/backend`:

```powershell
npm ci
```

`.env` is loaded relative to the backend project, not the shell's working directory. Update the local `.env` values before connecting to PostgreSQL. `.env` is ignored by Git; `.env.example` is the template. Do not use the example secret or database password outside local development.

Create separate development and test databases:

```sql
CREATE DATABASE event_management;
CREATE DATABASE event_management_test;
```

Set `DATABASE_URL` and `DATABASE_URL_TEST` in `.env` to the corresponding PostgreSQL connection strings.

## Database setup

```powershell
npm run prisma:generate
npm run prisma:validate
npm run prisma:migrate:dev
```

The migration creates the User, Event and Booking tables, foreign keys, unique constraints, indexes, and database checks for seat and price values. It also creates a PostgreSQL partial unique index allowing at most one CONFIRMED booking per user/event while allowing a user to rebook after cancellation.

For production, apply checked-in migrations with:

```powershell
npm run prisma:migrate:deploy
```

## Run and build

Start the development server from this directory:

```powershell
npm run dev
```

Default API base URL: `http://localhost:4000/api/v1`. Health endpoint: `GET http://localhost:4000/health`. Swagger UI: `http://localhost:4000/api-docs`.

Build and run production JavaScript:

```powershell
npm run build
npm start
```

The TypeScript output is written to `backend/dist`. If invoking npm from the parent directory, use `npm --prefix backend run dev` or `npm --prefix backend run build`.

## Environment

| Variable | Description |
|---|---|
| `NODE_ENV` | `development`, `test`, or `production` |
| `PORT` | HTTP port (defaults to `4000`) |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma |
| `DATABASE_URL_TEST` | Dedicated disposable PostgreSQL test database |
| `JWT_SECRET` | At least 32 characters; use a random production secret |
| `JWT_EXPIRES_IN` | JWT lifetime, e.g. `1h` or `1d` |
| `CORS_ORIGIN` | One or more comma-separated allowed origins |

`src/config/env.ts` validates these values during startup. The `.env` file path is resolved from the compiled/source config location, so the app does not depend on the caller's current directory.

## Implemented endpoints

All responses use `{ "success": true, "message": "...", "data": ... }` on success and `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }` for errors. Validation failures return `422`, malformed JSON returns `400`, missing authentication returns `401`, role failures return `403`, absent resources return `404`, domain/uniqueness conflicts return `409`, and unexpected errors return `500`. Production errors do not expose stacks or internal database messages.

### Authentication

| Method | Path | Auth | Behavior |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Validates name/email/password, hashes with bcrypt, creates USER, returns safe profile and JWT |
| POST | `/api/v1/auth/login` | Public | Verifies credentials and returns safe profile and JWT |
| GET | `/api/v1/auth/me` | Bearer JWT | Returns the current user's safe profile |

Registration never accepts a role. Password hashes are never returned.

To create the first administrator, register an account and promote it through a trusted database administration connection (never expose a role-changing route):

```sql
UPDATE "User"
SET "role" = 'ADMIN'::"UserRole"
WHERE "email" = 'admin@example.com';
```

### Events

| Method | Path | Auth | Behavior |
|---|---|---|---|
| POST | `/api/v1/events` | ADMIN | Creates an event; duplicate codes return `409` |
| GET | `/api/v1/events` | Public | Search/filter and paginate events |
| GET | `/api/v1/events/:id` | Public | Get one event |
| PUT | `/api/v1/events/:id` | ADMIN | Update event details while preserving booked-seat capacity |
| DELETE | `/api/v1/events/:id` | ADMIN | Delete only if no bookings reference the event |

List query parameters: `page`, `limit` (maximum 100), `search`, `location`, `from`, and `to`. Event codes are unique in PostgreSQL. Event dates must be future ISO 8601 date-times on creation/update.

### Bookings

| Method | Path | Auth | Behavior |
|---|---|---|---|
| POST | `/api/v1/bookings` | Bearer JWT | Creates one active booking, atomically reserves seats and calculates the price snapshot |
| GET | `/api/v1/bookings/my` | Bearer JWT | Lists only the authenticated user's bookings |
| GET | `/api/v1/bookings/:id` | Owner or ADMIN | Returns booking details; non-owner users receive `404` |
| PATCH | `/api/v1/bookings/:id/cancel` | Owner | Cancels before event start and restores seats in one transaction |

Booking request body:

```json
{
  "eventId": "00000000-0000-4000-8000-000000000001",
  "numberOfTickets": 2
}
```

The client cannot submit a user ID, ticket price, or total price. Ticket quantity is an integer greater than or equal to one. The service reads the current event price and stores a decimal total-price snapshot. Attempts to book a past event, oversell, create a second active booking for that user/event, or cancel more than once return a conflict.

The repository conditionally decrements seats only when enough remain and creates the booking in the same Prisma transaction. A partial unique index protects against concurrent active duplicate bookings. Cancellation conditionally changes only CONFIRMED bookings and restores their seats in the same transaction.

### Admin

| Method | Path | Auth | Behavior |
|---|---|---|---|
| GET | `/api/v1/admin/users` | ADMIN | Paginated safe user list; supports `page`, `limit`, `role`, and `search` |
| GET | `/api/v1/admin/bookings` | ADMIN | Paginated booking list; supports `page`, `limit`, `status`, `userId`, and `eventId` |

Admin list responses omit password hashes and include safe user/event summaries.

## Architecture

```text
backend/
  src/
    app.ts, server.ts           Express composition and graceful shutdown
    config/                     Environment, Prisma client and Swagger setup
    interfaces/                 Express request type augmentation
    middlewares/                Authentication, roles, validation, 404, errors
    modules/
      auth/                     Auth route/controller/service/validation
      users/                    Public-user type and persistence interface
      events/                   Event route/controller/service/repository/validation
      bookings/                 Booking route/controller/service/repository/validation
      admin/                    Admin list use cases and validation
    routes/                     API version routing
    utils/                      JWT, bcrypt, response/error, pagination
  prisma/                       PostgreSQL schema and checked-in migration
  tests/
    unit/                       Isolated service tests
    integration/                Supertest API tests and opt-in real DB suite
    fixtures/                   Factories and in-memory test repositories
```

Controllers translate HTTP input/output; services enforce business rules; repositories perform persistence operations. Route factories receive services, and `createApp` composes Prisma-backed defaults while accepting service overrides in tests. No frontend folder is created.

## Tests

```powershell
npm test
npm run test:coverage
npm run typecheck
```

Unit tests isolate service behavior using repository contracts. The default Supertest suite exercises Express routing, real validation/auth/authorization/controller/service code, and in-memory repositories; it checks API flows without requiring PostgreSQL.

The PostgreSQL integration suite executes the same application against the database and verifies persistence, database uniqueness, transactions, seat restoration, owner scoping and rollback after a duplicate-active-booking constraint. It is opt-in and requires migrations applied to a dedicated test database:

```powershell
$env:RUN_DB_INTEGRATION = "true"
npm run test:database
Remove-Item Env:\RUN_DB_INTEGRATION
```

The test cleanup utility refuses to run unless `NODE_ENV=test`, `RUN_DB_INTEGRATION=true`, and `DATABASE_URL` exactly matches `DATABASE_URL_TEST`. **Never point `DATABASE_URL_TEST` at development or production data.**

## Swagger/OpenAPI

Start the backend and open `http://localhost:4000/api-docs`. Swagger documents all implemented APIs, including auth requirements, request fields, parameters and response status codes. For future routes, add an `@openapi` block to its route file and schemas to `src/config/swagger.ts`.

## Business rules implemented

- Unique event codes, enforced by PostgreSQL.
- Admin-only event creation, update, and deletion.
- Prevent bookings for past events and validate ticket quantities.
- Prevent booking more seats than available, even under concurrent requests.
- Calculate booking totals on the server and store the price snapshot.
- One active booking per user/event; a cancelled user may book again.
- Users can access/cancel only their own bookings; ADMIN can read any booking.
- Users can cancel only before an event starts; repeat cancellation is rejected.
- Seat decrement/create and cancellation/seat restoration occur transactionally.
- Events with booking history cannot be deleted.

## Development checklist

- [x] `POST /api/v1/auth/register`
- [x] `POST /api/v1/auth/login`
- [x] `GET /api/v1/auth/me`
- [x] `POST /api/v1/events`
- [x] `GET /api/v1/events`
- [x] `GET /api/v1/events/:id`
- [x] `PUT /api/v1/events/:id`
- [x] `DELETE /api/v1/events/:id`
- [x] `POST /api/v1/bookings`
- [x] `GET /api/v1/bookings/my`
- [x] `GET /api/v1/bookings/:id`
- [x] `PATCH /api/v1/bookings/:id/cancel`
- [x] `GET /api/v1/admin/users`
- [x] `GET /api/v1/admin/bookings`
