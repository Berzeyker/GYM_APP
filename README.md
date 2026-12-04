# openGym Tracker

Ionic/Angular + Express + Neon PostgreSQL gym tracking app.

## What it includes

- Auth: register, login, logout, switch account (JWT + server-side sessions)
- Exercise catalog (~5632 exercises, public reference data)
- Routines and weekly plan
- Live workout session (sets, rest timer, PRs, autosave)
- Bodyweight tracking and stats

## Requirements

- Node.js 20+
- npm
- A Neon/Postgres database

## Setup

1. Install dependencies:

```bash
npm install
cd server
npm install
```

2. Configure the API:

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:

- `DATABASE_URL` - Neon/Postgres connection string
- `JWT_SECRET` - long random secret (required in production)
- `CORS_ORIGINS` - comma-separated allowed origins in production
- `PORT` - default `3000`
- `NODE_ENV` - `development` or `production`

3. Run API and web app in separate terminals:

```bash
# terminal 1
npm run server

# terminal 2
npm start
```

- API: `http://localhost:3000/api`
- Web: `http://127.0.0.1:4200`

## Testing

### Automated checks

```bash
npm run check:server
npm run lint
npm run build
npm test
```

### Manual smoke test

1. Register a user, log in, log out, log in again.
2. Confirm unauthenticated access to `/tabs/home` redirects to `/login`.
3. Home: save bodyweight and verify summary loads.
4. Plan: create/edit/duplicate/delete routine; assign to week; load starter plan.
5. Start: start free/routine session, log sets, finish session, verify recap.
6. Stats: verify summary, PRs, volume, recent sessions.
7. Exercises: catalog loads, search/filters work, open detail, add to routine.
8. Session expiry: clear token or wait for expiry; app should redirect to login on protected API 401.

## Security notes

- Protected API routes require `Authorization: Bearer <token>` and a valid server session.
- `/api/catalog/*` is public reference data; authenticated user data is served with `Cache-Control: no-store`.
- Auth endpoints are rate-limited; API has a general rate limit.
- CORS origins should be explicitly configured in production via `CORS_ORIGINS`.
- `server/node_modules` and `server/.env` are ignored by git; do not commit secrets.

## Production config

- Frontend production builds resolve API URL at runtime: same origin `/api` by default, or `localhost:3000/api` when served from dev ports 4200/8100. Override with `localStorage.setItem('opengym_api_url', 'https://your-api/api')`.
- Set a strong `JWT_SECRET` and explicit `CORS_ORIGINS` before deploying.
