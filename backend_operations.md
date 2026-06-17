# JK HabitFlow — Backend Operations Spec

This document is the contract between the **frontend (React + TanStack Start)**
and the **future backend (Java Spring Boot + MongoDB)**.

The frontend currently uses a **mock service layer** that persists to
`localStorage`. Every function in `src/services/*.ts` corresponds 1-to-1 with
an endpoint listed here. To go live, implement these endpoints and swap the
service layer to call `fetch`/`axios` against them — **no UI changes required**.

---

## 1. Conventions

- **Base URL:** `https://api.jkhabitflow.com` (configure per env)
- **Auth:** `Authorization: Bearer <JWT>` on every protected route
- **Content-Type:** `application/json`
- **Timestamps:** ISO 8601 strings (`"2026-06-17T08:00:00Z"`)
- **Dates:** `YYYY-MM-DD` (e.g. `"2026-06-17"`)
- **IDs:** UUID v4 strings
- **Errors:** `{ "error": { "code": "STRING", "message": "Human readable" } }` with HTTP 4xx/5xx
- **Pagination:** `?page=0&size=20` → `{ items: [], total, page, size }`

---

## 2. MongoDB Collections

Create the following collections. Suggested indexes in parentheses.

| Collection | Purpose | Indexes |
| --- | --- | --- |
| `users` | Auth identity | `email` (unique), `username` (unique) |
| `user_profiles` | Extended profile data | `userId` (unique) |
| `user_settings` | Theme / notifications / privacy | `userId` (unique) |
| `habit_journeys` | 90-day journeys / challenges | `userId`, `status` |
| `habits` | Habit definitions | `userId`, `journeyId`, `category` |
| `daily_habit_logs` | One doc per (habit, day) | `userId + date`, `habitId + date` (unique compound) |
| `weekly_summaries` | Aggregated weekly scores (cron-built) | `userId + weekStart` |
| `monthly_summaries` | Aggregated monthly scores (cron-built) | `userId + month` |
| `scores` | Per-day computed score snapshot (optional cache) | `userId + date` (unique) |
| `streaks` | Current/best streaks per user | `userId` (unique) |
| `achievements` | Unlocked badges | `userId`, `code` |
| `notifications` | In-app notification queue | `userId`, `read`, `createdAt` |
| `audit_logs` | Auto-close + admin actions | `userId`, `createdAt` |
| `password_reset_tokens` | Forgot-password flow | `token` (unique, TTL 30m) |
| `activity_logs` | User activity feed (admin analytics) | `userId`, `createdAt` |

---

## 3. Authentication Module

### 3.1 Signup

- **Method:** `POST`
- **URL:** `/api/auth/signup`
- **Collections written:** `users`, `user_profiles`, `user_settings`, `habit_journeys`
- **Frontend service:** `authService.signup()` (`src/services/authService.ts`)
- **Triggered by:** `<SignupForm>` on `/auth`

**Request**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "username": "johndoe",
  "email": "john@example.com",
  "password": "Strong#Pass1"
}
```

**Response 201**
```json
{
  "user": {
    "id": "uuid",
    "firstName": "John",
    "lastName": "Doe",
    "username": "johndoe",
    "email": "john@example.com",
    "createdAt": "2026-06-17T08:00:00Z"
  },
  "token": "JWT"
}
```

Backend MUST also create an empty active `habit_journeys` document
(`title: "My 90-Day Journey"`, `startDate: today`, `endDate: today + 89`).

**cURL**
```bash
curl -X POST https://api.jkhabitflow.com/api/auth/signup \
  -H 'Content-Type: application/json' \
  -d '{"firstName":"John","lastName":"Doe","username":"johndoe","email":"john@example.com","password":"Strong#Pass1"}'
```

### 3.2 Login

- **Method:** `POST` · **URL:** `/api/auth/login`
- **Collection read:** `users`
- **Frontend:** `authService.login()` → called from `<LoginForm>`

```json
{ "identifier": "johndoe or john@example.com", "password": "Strong#Pass1", "remember": true }
```
Response: same shape as signup.

```bash
curl -X POST https://api.jkhabitflow.com/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"johndoe","password":"Strong#Pass1","remember":true}'
```

### 3.3 Logout

`POST /api/auth/logout` · invalidate token · returns `204`.

### 3.4 Forgot / Reset Password

- `POST /api/auth/forgot-password` `{ "email": "..." }` — writes to `password_reset_tokens`, sends email
- `POST /api/auth/reset-password` `{ "token": "...", "password": "..." }` — consumes token, updates `users.passwordHash`

### 3.5 Current User

`GET /api/auth/me` — returns `{ user }` for the bearer token. Frontend calls this on app boot.

---

## 4. Profile & Settings

### 4.1 Profile
- `GET  /api/profile` → `UserProfile` · reads `user_profiles`
- `PUT  /api/profile` (body: any subset of profile fields) · writes `user_profiles`
- Frontend: `profileService.get/update` from `src/routes/profile.tsx`.

```bash
curl -X PUT https://api.jkhabitflow.com/api/profile \
  -H 'Authorization: Bearer <JWT>' -H 'Content-Type: application/json' \
  -d '{"mobile":"+91...","gender":"male","dob":"1995-05-12","occupation":"SWE","bio":"Builder."}'
```

### 4.2 Settings
- `GET /api/settings`, `PUT /api/settings` → `user_settings`
- Frontend: `settingsService.get/update` from `src/routes/settings.tsx`.

---

## 5. Habit Journeys

| Method | URL | Collection | Frontend |
| --- | --- | --- | --- |
| GET | `/api/journeys` | `habit_journeys` | `journeyService.list` |
| POST | `/api/journeys` | `habit_journeys` | `journeyService.create` (`/journey` page) |
| PUT | `/api/journeys/{id}` | `habit_journeys` | `journeyService.update` |
| DELETE | `/api/journeys/{id}` | `habit_journeys` | `journeyService.remove` |

**Create body**
```json
{ "title": "90 Days to Strong", "description": "Gym + diet", "startDate": "2026-06-17", "endDate": "2026-09-14", "status": "active" }
```

```bash
curl -X POST https://api.jkhabitflow.com/api/journeys \
  -H 'Authorization: Bearer <JWT>' -H 'Content-Type: application/json' \
  -d '{"title":"90 Days to Strong","startDate":"2026-06-17","endDate":"2026-09-14","status":"active"}'
```

---

## 6. Habits

| Method | URL | Collection | Frontend |
| --- | --- | --- | --- |
| GET | `/api/habits` | `habits` | `habitService.list` (dashboard, habits, calendar) |
| POST | `/api/habits` | `habits` | `habitService.create` (`HabitDialog`) |
| PUT | `/api/habits/{id}` | `habits` | `habitService.update` |
| DELETE | `/api/habits/{id}` | `habits` (+ cascade `daily_habit_logs`) | `habitService.remove` |
| POST | `/api/habits/{id}/pause` | `habits` (`paused=true`) | `habitService.pause` |
| POST | `/api/habits/{id}/resume` | `habits` (`paused=false`) | `habitService.resume` |

**Create body**
```json
{
  "journeyId": "uuid|null",
  "name": "Read 30 minutes",
  "description": "Non-fiction",
  "category": "learning",
  "priority": "medium",
  "targetDays": 90,
  "startDate": "2026-06-17",
  "endDate": "2026-09-14"
}
```

```bash
curl -X POST https://api.jkhabitflow.com/api/habits \
  -H 'Authorization: Bearer <JWT>' -H 'Content-Type: application/json' \
  -d '{"name":"Gym","category":"fitness","priority":"high","targetDays":90,"startDate":"2026-06-17"}'
```

---

## 7. Daily Habit Logs (Tracking)

### 7.1 Read range
- `GET /api/habit-logs?from=2026-06-01&to=2026-06-30`
- Returns `DailyHabitLog[]` from `daily_habit_logs` for the user.
- Frontend: `habitService.logs` / `habitService.logsForDate` (calendar, dashboard, habits).

### 7.2 Upsert log
- `PUT /api/habit-logs` (idempotent upsert by `habitId + date + userId`)
- Collection: `daily_habit_logs`
- Frontend: `habitService.setStatus` (clicking Done / Partial / Miss on the Habits page).

```json
{ "habitId": "uuid", "date": "2026-06-17", "status": "completed", "note": "morning session" }
```
Status enum: `"completed" | "partial" | "not_completed"`.

```bash
curl -X PUT https://api.jkhabitflow.com/api/habit-logs \
  -H 'Authorization: Bearer <JWT>' -H 'Content-Type: application/json' \
  -d '{"habitId":"...","date":"2026-06-17","status":"completed"}'
```

### 7.3 Auto-close cron (CRITICAL backend job)

- **Schedule:** every minute, but only acts at `23:59` in **user-local timezone**.
- **URL (manual trigger / internal):** `POST /api/habit-logs/auto-close`
- **Logic:** for every active (`paused=false`, `startDate <= today`) habit
  with no log for the closing day, insert
  `{ status: "not_completed", source: "auto_close" }` and append an entry
  to `audit_logs`.
- **Frontend:** the mock runs `habitService.autoClose()` on app load as a
  safety net — once the cron is implemented, remove that call from
  `src/components/layout/AppShell.tsx`.

---

## 8. Scoring

The frontend computes scores client-side in `src/services/scoreService.ts`. The
**server should mirror the same formulas** and cache results into `scores`,
`weekly_summaries`, `monthly_summaries`, `streaks` for efficient analytics.

Formulas:
- `completed = 100`, `partial = 50`, `not_completed = 0`, `no_update = 0`
- `dailyScore = round(sum(points) / activeHabitCount)`
- `consistency% = (days with any progress / tracked days) * 100`
- `focusScore = round(avg(dailyScore))` over the window
- `completion% = sum(completed) / sum(activeHabitCount) * 100`
- `streak` = consecutive days (back from today) where `completed + partial >= ceil(total/2)`

Endpoints:
- `GET /api/scores/daily?date=YYYY-MM-DD` → `DailyScore`
- `GET /api/scores/range?from=&to=` → `DailyScore[]`
- `GET /api/scores/streak` → `{ current, best }`
- `GET /api/scores/summary?period=week|month|90` → aggregated KPIs

---

## 9. Analytics

`GET /api/analytics/overview` → returns everything the **Analytics page**
needs in one request (used to be N small queries client-side):

```json
{
  "week": [{ "date": "...", "score": 80 }],
  "month": [{ "date": "...", "score": 75 }],
  "statusDistribution": { "completed": 40, "partial": 12, "not_completed": 5, "no_update": 8 },
  "categoryDistribution": [{ "category": "fitness", "count": 3 }]
}
```
Reads: `daily_habit_logs`, `habits`.

```bash
curl https://api.jkhabitflow.com/api/analytics/overview \
  -H 'Authorization: Bearer <JWT>'
```

---

## 10. Achievements

| Method | URL | Collection | Frontend |
| --- | --- | --- | --- |
| GET | `/api/achievements` | `achievements` | `achievementService.list` |
| POST | `/api/achievements/evaluate` | `achievements` | called by streak cron |

Catalog (must mirror frontend constants in `src/services/achievementService.ts`):
`STREAK_3` (3d), `STREAK_7` (7d), `STREAK_30` (30d), `STREAK_60` (60d), `STREAK_90` (90d).

---

## 11. Notifications (Future)

| Method | URL | Collection |
| --- | --- | --- |
| GET | `/api/notifications?unread=true` | `notifications` |
| POST | `/api/notifications/{id}/read` | `notifications` |
| POST | `/api/notifications/read-all` | `notifications` |

Types: `daily_reminder`, `goal_reminder`, `missed_habit`, `achievement_unlocked`.
Triggered by backend jobs (auto-close cron, achievement cron, scheduler).

---

## 12. Admin (Future)

Behind `ROLE_ADMIN`:

- `GET /api/admin/users` → paginated `users`
- `GET /api/admin/users/{id}` → full profile + stats
- `POST /api/admin/users/{id}/suspend`
- `GET /api/admin/analytics/overview` — DAU/WAU/MAU, retention, top categories
- `GET /api/admin/audit-logs?from=&to=`

---

## 13. Frontend Action → API Call Map

| User action (UI) | Service call | HTTP | Collection(s) | Notes |
| --- | --- | --- | --- | --- |
| Submit signup form | `authService.signup` | `POST /api/auth/signup` | users, user_profiles, user_settings, habit_journeys | Auto-creates empty 90-day journey |
| Submit login form | `authService.login` | `POST /api/auth/login` | users | Returns JWT |
| Click "Forgot password" | `authService.forgotPassword` | `POST /api/auth/forgot-password` | password_reset_tokens | Sends email |
| Sign out (header / settings) | `authService.logout` | `POST /api/auth/logout` | — | Clears session |
| Open dashboard / any page | `authService.current` | `GET /api/auth/me` | users | Hydrates user on load |
| Open dashboard | `habitService.list` + `habitService.logs` + `scoreService.*` | `GET /api/habits`, `GET /api/habit-logs?from=&to=`, `GET /api/scores/summary` | habits, daily_habit_logs, scores | Many reads — can be combined into `/api/dashboard/overview` |
| Create habit (HabitDialog) | `habitService.create` | `POST /api/habits` | habits | |
| Edit habit | `habitService.update` | `PUT /api/habits/{id}` | habits | |
| Delete habit | `habitService.remove` | `DELETE /api/habits/{id}` | habits, daily_habit_logs | Cascade |
| Pause / Resume habit | `habitService.pause/resume` | `POST /api/habits/{id}/pause\|resume` | habits | |
| Click Done / Partial / Miss on a habit | `habitService.setStatus` | `PUT /api/habit-logs` | daily_habit_logs | Upsert by (habitId,date) |
| App boot at midnight (or cron) | `habitService.autoClose` | `POST /api/habit-logs/auto-close` | daily_habit_logs, audit_logs | Server cron in prod |
| Open Calendar page | `habitService.list` + `habitService.logs` | `GET /api/habits`, `GET /api/habit-logs?from=&to=` | habits, daily_habit_logs | |
| Click a calendar day | `habitService.logsForDate` | `GET /api/habit-logs?from=DATE&to=DATE` | daily_habit_logs | Or cached in the range call |
| Open Analytics page | `scoreService.range/consistency/focus` | `GET /api/analytics/overview` | habits, daily_habit_logs | One-shot endpoint preferred |
| Create journey | `journeyService.create` | `POST /api/journeys` | habit_journeys | |
| Cancel journey | `journeyService.update` | `PUT /api/journeys/{id}` | habit_journeys | `status=cancelled` |
| Open Achievements page | `achievementService.evaluate` | `GET /api/achievements` | achievements | Server should auto-unlock via cron after each log write |
| Update profile | `profileService.update` | `PUT /api/profile` | user_profiles | |
| Update settings (theme/notifications/privacy) | `settingsService.update` | `PUT /api/settings` | user_settings | |

---

## 14. Pending Backend Work — Checklist

The following must be built on the Java/Spring side to fully replace the
current mock layer:

- [ ] All endpoints in sections 3–11 above
- [ ] JWT issuance + refresh + middleware
- [ ] MongoDB schema/indexes per section 2
- [ ] **Auto-close cron** at user-local 23:59 (section 7.3) — **highest priority**
- [ ] Streak evaluation cron → writes `streaks` + unlocks `achievements`
- [ ] Weekly + monthly summary builder cron → `weekly_summaries`, `monthly_summaries`
- [ ] Password reset email integration (SES/Mailgun)
- [ ] Notification dispatch (in-app + future push/email)
- [ ] Admin role + endpoints (section 12)
- [ ] Rate limiting on auth endpoints
- [ ] CORS allow-list for frontend domain
- [ ] Input validation mirroring the Zod rules in `src/routes/auth.tsx` and `src/routes/habits.tsx`

When endpoints are ready, swap each function body in `src/services/*.ts`
with a `fetch` call — the components and types stay identical.
