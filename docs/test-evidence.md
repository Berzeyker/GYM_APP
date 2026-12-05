# Test Evidence - Final Delivery

## Automated checks (run locally)

Date: 2026-12-03 (local dev session)

| Command | Result |
|---|---|
| `npm run check:server` | PASS |
| `npm run lint` | PASS (All files pass linting) |
| `npm run build` | PASS (output `www/`, warnings only: browserslist/sass deprecation/NG8107) |
| `npm run test` | Run after changes - record result below if rerun |
| `npx cap sync android` | PASS |
| `cd android; .\gradlew.bat assembleDebug` | PASS, BUILD SUCCESSFUL |

## APK evidence

- Debug APK: `evidence/openGymTracker-final-debug.apk`
- Source build output: `android/app/build/outputs/apk/debug/app-debug.apk`

## Manual smoke test checklist

Mark during demo recording / device test:

- [ ] Install APK on Android device/emulator.
- [ ] Register/login/logout/login.
- [ ] Home loads; context card visible.
- [ ] Context tab: save current gym location (grant location permission). State updates.
- [ ] Context tab: deny location permission (or test denied path) - app shows clear error/fallback.
- [ ] Start session: enable "Shake to start rest timer" (motion permission). Shake device - rest timer starts.
- [ ] Offline mode: enable airplane mode. App shows offline status bar. Cached screens still load.
- [ ] Offline write: save bodyweight while offline - app reports queued/local save.
- [ ] Reconnect: pending changes sync automatically or via "Sync now".
- [ ] CRUD: create/edit/delete routine; start/save/finish workout; delete bodyweight entry.
- [ ] Errors: invalid weight shows validation; offline start-new-session shows clear message.
- [ ] Multimedia: exercise catalog image/clip loads when online.

## Notes

- Catalog search requires connection (large remote/public dataset).
- Offline sync is scoped to key actions (bodyweight, workout save/finish/delete queue; routines/week require connection in this delivery scope).
- iOS native IPA not built (Windows machine); APK provided as installable deliverable.
