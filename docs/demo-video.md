# Demo Video Script (Final Delivery)

Target: 5-8 minutes. Show app running and explain decisions briefly.

## 1. Intro (20s)
- "openGym Tracker - Ionic/Angular/TS + Express + Neon. Final delivery includes offline, reconnection, geolocation, accelerometer sensor, and context-dependent behavior."
- Show APK installed / app launching.

## 2. Architecture (30s)
- Open `docs/architecture.md` diagram.
- Explain: Angular client -> Express REST -> Neon DB; Preferences cache/sync queue; Capacitor plugins for network/geolocation/motion.

## 3. Auth + CRUD (60s)
- Register/login.
- Create/edit routine, assign week, log bodyweight, start/finish workout (CRUD + REST + remote DB).

## 4. Geolocation + permission (45s)
- Open Context tab/Home. Tap "Save current location as gym".
- Show permission prompt/accepted state.
- Show distance/state (`at-gym/near-gym/away`). Explain fallback if denied.

## 5. Sensor + context behavior (45s)
- Start workout. Enable "Shake to start rest timer".
- Shake device (accelerometer) and show rest timer starts.
- Mention permission/support handling.

## 6. Offline + reconnection (60s)
- Turn airplane mode on. Show offline status bar.
- Navigate cached screen; save bodyweight or workout change; show queued/pending sync message.
- Turn network back on; show auto/manual sync and updated state.

## 7. Error handling + tests (30s)
- Show invalid input / denied permission / offline action message.
- Show `docs/test-evidence.md` and passing commands.

## 8. Close (20s)
- Mention AI-assisted parts and how verified (lint/build/server check/smoke/APK build).
- Show repo and APK file.
