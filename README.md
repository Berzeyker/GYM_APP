# openGym Tracker - Final Delivery

## Rubric mapping (gym-relevant scope)

| Rubric item | Implementation | Evidence / where |
|---|---|---|
| Ionic + Angular + TypeScript | Ionic 9 + Angular 22 standalone + TS | `package.json`, `src/` |
| Navigation | Tabs + guarded routes + routine edit route | `src/app/app.routes.ts`, `src/app/tabs/*` |
| Local persistence | Capacitor Preferences via `StorageService`, cache + sync queue | `src/app/services/storage.ts`, `api-cache.service.ts`, `offline-sync.service.ts` |
| CRUD | Routines/week, workouts, bodyweight, legacy exercises scoped by user | `server/gym-routes.js`, `server/index.js` |
| Client-Server + REST API | Angular HttpClient -> Express REST `/api` | `src/app/services/*`, `server/index.js` |
| Remote DB | Neon PostgreSQL via `pg` | `server/db.js`, `server/.env.example` |
| Offline work | Cached reads + queued writes for key actions; local bodyweight/workout save fallback | `ApiCacheService`, `OfflineSyncService`, `NetworkService` |
| Connection recovery | Network listener + global status bar + manual/auto sync flush on reconnect | `app.component.ts`, `NetworkService`, `OfflineSyncService` |
| Multimedia | Exercise catalog images/clips | `exercises` UI, `server/public/ex` |
| Geolocation | Save gym location, compute distance/state (at/near/away) | `LocationContextService`, `context` page, Home |
| At least one sensor | Accelerometer shake detection starts rest timer during active session | `MotionSensorService`, `start` page |
| Context-dependent behavior | UI/actions change by online/offline + gym distance + active session + pending sync | `Home`, `Start`, `Context`, status bar |
| Permissions handling | Location and motion permission request/check/denied messages; Android manifest permissions | `LocationContextService`, `MotionSensorService`, `AndroidManifest.xml` |
| Error handling | API errors, offline fallback, sync errors, permission/sensor unavailable messages | services + pages |
| Git history | Commits on `main` | `git log` |
| APK/installable | Debug APK generated | `evidence/openGymTracker-final-debug.apk` |
| Demo video | Record using checklist below | `docs/demo-video.md` |
| Technical README | This file + setup/testing notes | `README.md` |
| Architecture diagram | Mermaid diagram | `docs/architecture.md` |
| Test evidence | Commands + manual test checklist + evidence folder | `docs/test-evidence.md`, `evidence/` |
| AI development log | Prompted changes, verification, decisions | `docs/ai-development-log.md` |

## Requirements

- Node.js 20+
- npm
- Neon/Postgres database
- Android Studio / Android SDK + JDK 17+ for APK build (Windows machine already had Android Studio JBR)

## Setup

```bash
npm install
cd server
npm install
cp .env.example .env
# edit server/.env
```

Required server env vars (`server/.env`):
- `DATABASE_URL` - Neon/Postgres connection string
- `JWT_SECRET` - long random secret (required in production)
- `CORS_ORIGINS` - comma-separated allowed origins in production
- `PORT` - default `3000`

Run:
```bash
# terminal 1
npm run server
# terminal 2
npm start
```

- API: `http://localhost:3000/api`
- Web: `http://127.0.0.1:4200`

## Android APK (final deliverable)

Because final delivery is easier as APK (iPhone owner without Mac/Xcode), Android is the installable target.

> **Demo on a physical phone:** the native app cannot use `localhost` (that points to the phone
> itself). `src/environments/environment.prod.ts` has a `DEBUG_API_HOST` constant that must contain
> the dev machine LAN address (e.g. `192.168.100.11:3000`). Phone and PC must be on the same Wi-Fi.
> Keep the API running (`npm run server`) before opening the APK.


Build steps:
```bash
npm run build
npx cap sync android
# set JAVA_HOME to Android Studio JBR and ANDROID_HOME to Android SDK
cd android
.\gradlew.bat assembleDebug
```

Generated APK:
- `android/app/build/outputs/apk/debug/app-debug.apk`
- Delivery copy: `evidence/openGymTracker-final-debug.apk` (ignored by git)

**Download / distribution:** the APK is ~146 MB, above GitHub's 100 MB file limit, so it is
published as a **GitHub Release asset** (Releases -> `v1.0.0`) instead of a normal commit.
Add the release asset URL here when published:

- APK download: `<ADD_GITHUB_RELEASE_ASSET_URL>`
- Alternative: Google Drive link. See `docs/delivery-checklist.md`.


## Offline, sync and context

- **Offline reads**: Home/Routines/Week/Stats/Active workout use cache fallback when API unavailable.
- **Offline writes (scoped)**: bodyweight save/delete is queued locally; active workout save/finish/delete queues when offline/network fails. Pending ops are stored in Preferences and flushed on reconnect.
- **Geolocation**: user saves current location as gym location. App computes distance and classifies `at-gym/near-gym/away`.
- **Sensor**: Start session has "Shake to start rest timer" using accelerometer. Permission/support errors are shown.
- **Permissions**: location and motion permission checks/requests; denied state is reported and app continues.

## Security notes

- Protected API routes require Bearer token + valid server session.
- Legacy `/api/exercises` is scoped by authenticated user.
- No public user listing endpoint.
- CORS allowlist, helmet, rate limiting, no-store on protected API responses.
- Do not commit `server/.env`, `server/node_modules`, `android/local.properties`.

## Automated checks

```bash
npm run check:server
npm run lint
npm run build
npm test
```

## Manual test checklist

See `docs/test-evidence.md`. Minimum rubric demo:
1. Login/register (auth).
2. Home shows context status and cached/online behavior.
3. Set gym location (geolocation permission). Refresh context.
4. Start workout and enable shake sensor (motion permission/sensor). Shake phone to start rest.
5. Turn airplane mode/offline: save bodyweight or workout change; observe pending sync. Reconnect and sync.
6. Show CRUD: routine create/edit/delete, workout finish, bodyweight delete.
7. Show error handling: denied permission / offline action / invalid input.

## Known limitations / honest scope

- Offline sync is intentionally scoped to key actions; full conflict-free distributed sync is out of scope.
- Exercise catalog search requires connection (large public dataset); cached app data covers core gym tracking.
- iOS native build not generated because development machine is Windows; APK provided as installable deliverable.
- `server/public/ex/` catalog media is large/local and ignored as appropriate; app expects catalog build/media setup.

