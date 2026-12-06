# Delivery Checklist - openGym Tracker

Use this list before submitting. Tick each item.

## 1. Code and repository

- [x] Source code pushed to GitHub (`main`).
- [x] `server/.env` and other secrets are **not** committed.
- [x] Latest commit includes final features, APK and docs.
- [ ] Repository is public or the teacher has access.
- [ ] You can show `git log --oneline` with meaningful history.

Repository: https://github.com/Berzeyker/GYM_APP (old URL redirects from `ShouldIBuyIt`).

## 2. Installable deliverable (APK)

- [x] APK built from the latest code (`assembleDebug` -> BUILD SUCCESSFUL).
- [x] APK size reduced below 50 MB (~6.7 MB).
- [x] APK committed to the repo: `evidence/openGymTracker-final-debug.apk`.
- [ ] APK uploaded to the assignment platform.

Size optimization applied:
- Removed unused 56 MB background video (`backvideo.mp4`).
- Re-encoded the login background video from 4K/27 Mbps to 720p H.264 (~1.2 MB).
- Resized the two background JPGs (4096px/5616px -> 1920px, ~0.2 MB each).

If you also want a GitHub Release, upload the same APK as a release asset
(optional; no longer required because the file is under 100 MB).

## 3. Documentation

- [x] `README.md` - setup, run, APK build, rubric mapping, limitations.
- [x] `docs/architecture.md` - Mermaid diagram + context behavior.
- [x] `docs/test-evidence.md` - automated results + manual checklist.
- [x] `docs/ai-development-log.md` - AI usage, verification, decisions.
- [x] `docs/demo-video.md` - script and recording order.
- [x] `docs/documentacion-completa.md` - consolidated Spanish documentation.
- [x] `docs/delivery-checklist.md` - this file.
- [ ] Screenshots referenced by the manual checklist exist in `evidence/screenshots/`.

## 4. Screenshots to capture (minimum)

Save as PNG/JPG in `evidence/screenshots/`:

1. App installed / launch screen.
2. Login or register.
3. Home with context card (online).
4. Context tab: location permission granted + gym location saved + `at/near/away`.
5. Context tab: permission denied / fallback message.
6. Start: "Shake to start rest timer" enabled + rest timer started by shake.
7. Offline status bar (airplane mode).
8. Offline write showing pending/queued sync.
9. After reconnect: sync completed, no pending operations.
10. CRUD: routine saved, workout finished, bodyweight entry.
11. Validation/error message.
12. Terminal: `npm test` (17 passed), `npm run lint`, `npm run build`, `BUILD SUCCESSFUL`.

## 5. Demo video

- [ ] 5-8 minutes, audio explains what is happening.
- [ ] Shows auth, CRUD, geolocation + permission, sensor/shake, offline + reconnect, errors.
- [ ] Shows architecture diagram and test evidence.
- [ ] Compressed if needed: H.264 MP4, 720p/1080p, CRF 24-28 (HandBrake or ffmpeg).
- [ ] Uploaded to YouTube (unlisted), Drive, or attached per teacher instructions.

## 6. Defense readiness

Be ready to answer:

- Client/server flow: Ionic/Angular -> Express REST -> Neon PostgreSQL.
- Why Capacitor + APK (Windows machine, no Mac/Xcode for iOS).
- How offline works: Preferences cache + queued writes + flush on reconnect.
- Why offline sync is scoped to key actions (honest limitation).
- How permissions are handled (location/motion) and what happens when denied.
- How the APK size was reduced (media optimization).
- What the AI did, what you verified, and what you changed manually.
