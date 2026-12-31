# MealTrack architecture

## Overview

```
Browser ──> Next.js (frontend, :3000) ──/api/* rewrite──> Express (backend, :4000) ──Prisma──> PostgreSQL (Neon)
```

The browser only talks to the Next.js origin, so the session cookie is first-party and no CORS setup is needed. Only the backend knows `DATABASE_URL`. PostgreSQL is the only store for user data.

| Layer | Responsibility |
| --- | --- |
| `frontend/` | Pages, forms, charts. No database access. |
| `backend/src/routes` | URL to controller mapping and middleware |
| `backend/src/controllers` | HTTP input and output only |
| `backend/src/services` | Business rules, transactions, ownership checks |
| `backend/src/validators` | Zod schemas for every request |
| `backend/src/middleware` | Authentication, validation, error handling |
| `backend/src/config` | Environment and Prisma client |
| `backend/prisma` | Schema and migrations |

## Decisions

- **Prisma 7, pinned.** Prisma 8 replaced `schema.prisma` and `prisma/migrations` with a different contract workflow.
- **Sessions live in the database.** The browser gets a random token in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production). Only its SHA-256 hash is stored, and logout deletes the row.
- **Two ways to sign in:** email and password (hashed with Argon2id), or "Continue with Google" (OpenID Connect, handled by the backend). Google accounts are matched by Google's permanent account ID, and both ways create the same kind of session. The Gmail API is not used.
- **Totals are never stored.** Food items hold nutrition for one serving, and totals are always `value * quantity`, summed from the rows.
- **Food items are snapshots.** Editing or deleting a library food never changes past meals. Neither does changing goals.
- **Dates eaten and weighed are `DATE` columns**, exchanged as `YYYY-MM-DD`. "Today" comes from the user's device, so time zones cannot move a meal to another day.
- **User isolation is enforced twice.** Every query filters by the session's user, and a composite foreign key stops a meal from using another user's category.
- **Categories in use cannot be deleted**, so removing one can never remove meal history.

## API

All routes except register, login, the Google routes and health need a session. Another user's record returns 404.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `/login`, `/logout`; `GET, PATCH /api/auth/me`; `PUT /api/auth/password`; `GET /api/auth/google`, `/api/auth/google/callback` |
| Meals | `GET, POST /api/meals` (by `date`, `month`, or `from` and `to`); `GET /api/meals/history` (filters: `from`, `to`, `categoryId`, `search`, `page`); `GET, PUT, DELETE /api/meals/:id`; `POST /api/meals/:id/duplicate` |
| Food items | `POST /api/meals/:id/items`; `PUT, DELETE /api/food-items/:id` |
| Food library | `GET, POST /api/foods` (`search`); `PUT, DELETE /api/foods/:id` |
| Categories | `GET, POST /api/categories`; `PUT, DELETE /api/categories/:id` |
| Nutrition | `GET /api/nutrition/daily`, `/weekly`, `/monthly`, `/analytics` |
| Goals | `GET, POST, PUT /api/goals` |
| Weight | `GET, POST /api/weights`; `PUT, DELETE /api/weights/:id` |

## Phases

- [x] 1. Inspection and architecture
- [x] 2. Database schema and connection
- [x] 3. Authentication and protected routes, including Continue with Google
- [x] 4. Dashboard and daily summaries
- [x] 5. Meal tracking and custom categories
- [x] 6. Food library
- [x] 7. Calendar and history
- [x] 8. Analytics
- [x] 9. Nutrition goals
- [x] 10. Weight tracking
- [x] 11. Responsive polish and dark mode
- [x] 12. Final testing and fixes
