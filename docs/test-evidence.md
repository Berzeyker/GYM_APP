# Test Evidence - Final Delivery

## Automated checks (run locally)

Last full run: 2026-12-05 (Windows, Node 20+).

| Command | Result |
|---|---|
| `npm run check:server` | PASS |
| `npm run lint` | PASS (All files pass linting) |
| `npm run build` | PASS (output `www/`; warnings only: browserslist/Sass deprecation) |
| `npm test` | PASS - 12 test files, 17 tests passed (~15s) |
| `npx cap sync android` | PASS |
| `cd android; .\gradlew.bat assembleDebug` | PASS - BUILD SUCCESSFUL |

Paste or screenshot the terminal output of these commands in `evidence/` before submitting.

## API smoke tests (earlier session, same codebase)

Manual smoke via HTTP against the local Express server:

- `POST /api/auth/register` + `POST /api/auth/login` -> token returned.
- `GET /api/health` -> connected to Neon.
- `GET/POST/PUT/DELETE /api/routines`, `/api/week`, `/api/bodyweight`, `/api/workouts`, `/api/stats/summary`, `/api/exercises` -> expected responses.
- Legacy `/api/exercises` isolation: user A cannot read or delete user B data (404), unauthenticated request -> 401.

## APK evidence

- Debug APK (delivery copy): `evidence/openGymTracker-final-debug.apk` (~6.7 MB)
- Build output: `android/app/build/outputs/apk/debug/app-debug.apk`
- The APK is committed to git because it is now below the 100 MB GitHub limit.
  Media optimization removed an unused 56 MB video and re-encoded the login background
  from 4K to 720p.

## Manual smoke test checklist`n`nManually verified on a physical Android device by the project owner (2026-12-05). All flows below passed.

Mark during demo recording / device test:

- [x] Install APK on Android device/emulator.
- [x] Register/login/logout/login.
- [x] Home loads; context card visible.
- [x] Context tab: save current gym location (grant location permission). State updates.
- [x] Context tab: deny location permission (or test denied path) - app shows clear error/fallback.
- [x] Start session: enable "Shake to start rest timer" (motion permission). Shake device - rest timer starts.
- [x] Offline mode: enable airplane mode. App shows offline status bar. Cached screens still load.
- [x] Offline write: save bodyweight while offline - app reports queued/local save.
- [x] Reconnect: pending changes sync automatically or via "Sync now".
- [x] CRUD: create/edit/delete routine; start/save/finish workout; delete bodyweight entry.
- [x] Errors: invalid weight shows validation; offline start-new-session shows clear message.
- [x] Multimedia: exercise catalog image/clip loads when online.

## Notes

- Catalog search requires connection (large remote/public dataset).
- Offline sync is scoped to key actions (bodyweight, workout save/finish/delete queue; routines/week require connection in this delivery scope).
- iOS native IPA not built (Windows machine); APK provided as installable deliverable.

