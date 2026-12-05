# Architecture - openGym Tracker

## Overview

openGym Tracker is a context-aware gym app built with Ionic/Angular (client), Express (REST API), and Neon PostgreSQL (remote DB). The Android APK is packaged with Capacitor.

```mermaid
flowchart LR
  subgraph Device[Android Device / APK]
    UI[Ionic Angular UI\nHome/Plan/Start/Stats/Context]
    Services[Angular Services]
    Cache[(Capacitor Preferences\ncache + sync queue + session)]
    Net[NetworkService\n@capacitor/network]
    Geo[LocationContextService\n@capacitor/geolocation]
    Motion[MotionSensorService\n@capacitor/motion]
    UI --> Services
    Services --> Cache
    Services --> Net
    Services --> Geo
    Services --> Motion
  end

  subgraph Server[Express API]
    API[REST /api/*\nauth, routines, workouts,\nbodyweight, stats, catalog]
    Auth[JWT + server sessions]
    Sec[helmet, rate limit, CORS, no-store]
    API --> Auth
    API --> Sec
  end

  subgraph Cloud[Remote]
    DB[(Neon PostgreSQL)]
    Media[Catalog media /ex/*]
  end

  Services -->|HTTPS Bearer token| API
  API --> DB
  UI -->|images/clips| Media

  Net -. online/offline .-> UI
  Geo -. at-gym/near-gym/away .-> UI
  Motion -. shake event .-> UI
  Cache -. pending ops flush on reconnect .-> API
```

## Main components

- **Client**: Ionic/Angular standalone components, route guards, auth interceptor.
- **Local persistence**: `StorageService` wraps Capacitor Preferences. `ApiCacheService` caches read models per user and applies offline fallback. `OfflineSyncService` stores pending write operations and flushes them when connection returns.
- **Context awareness**: `NetworkService` exposes online/offline; `LocationContextService` saves gym coordinates and computes distance/state; `MotionSensorService` detects accelerometer shake to start rest timer.
- **Server**: Express REST API with JWT auth, server-side sessions, Neon PostgreSQL, catalog routes, gym CRUD/stats routes.
- **Installable**: Capacitor Android project generates debug APK.

## Context-dependent behavior

| Context | Behavior |
|---|---|
| Online | Normal API calls, fresh data, sync flush |
| Offline | Cached reads, status bar warning, key writes queued locally |
| Reconnected | Pending sync flushes automatically/manual button |
| At/Near gym | Home/Start show context message encouraging workout |
| Away/permission denied | App still usable; location context marked unavailable/denied |
| Shake during active session | Rest timer starts (sensor feature) |
