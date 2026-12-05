# Delivery Checklist - openGym Tracker

Use this list before submitting. Tick each item.

## 1. Code and repository

- [x] Source code pushed to GitHub (`main`).
- [x] `server/.env` and other secrets are **not** committed.
- [x] Latest commit includes final features and docs.
- [ ] Repository is public or the teacher has access.
- [ ] You can show `git log --oneline` with meaningful history.

Repository: https://github.com/Berzeyker/GYM_APP (old URL redirects from `ShouldIBuyIt`).

## 2. Installable deliverable (APK)

- [ ] APK built from the latest code (`assembleDebug` -> BUILD SUCCESSFUL).
- [ ] APK uploaded to **GitHub Releases** (recommended) or shared by Drive link.
- [ ] Link to the APK included in the README and in the submission message.

Why not inside the repo: the APK is ~146 MB and GitHub blocks files over 100 MB.
A GitHub Release asset accepts large files (up to 2 GB) and is the normal way to
publish a binary.

Steps to publish a Release:
1. GitHub repo -> **Releases** -> **Create a new release**.
2. Tag: `v1.0.0`, title: `openGym Tracker - Final Delivery`.
3. Attach `openGymTracker-final-debug.apk`.
4. Publish, then copy the asset URL into `README.md` (section "Android APK").

## 3. Documentation

- [x] `README.md` - setup, run, APK build, rubric mapping, limitations.
- [x] `docs/architecture.md` - Mermaid diagram + context behavior.
- [x] `docs/test-evidence.md` - automated results + manual checklist.
- [x] `docs/ai-development-log.md` - AI usage, verification, decisions.
- [x] `docs/demo-video.md` - script and recording order.
- [x] `docs/delivery-checklist.md` - this file.
- [ ] Screenshots referenced by the manual checklist exist in `evidence/`.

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
- What the AI did, what you verified, and what you changed manually.
