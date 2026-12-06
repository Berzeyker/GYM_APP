# openGym Tracker — Documentación completa

Documento único de entrega: descripción de la app, arquitectura, instalación, uso,
pruebas, seguridad, compilación del APK, limitaciones y registro de desarrollo con IA.

- **Proyecto:** openGym Tracker
- **Repositorio:** https://github.com/Berzeyker/GYM_APP
- **Tipo de entregable:** APK Android instalable + código fuente + documentación
- **Fecha de entrega:** diciembre 2026

---

## 1. Descripción general

openGym Tracker es una aplicación móvil para registrar entrenamientos de gimnasio.
Permite crear rutinas, organizar la semana, iniciar sesiones de entrenamiento,
registrar series/pesos, guardar peso corporal y consultar estadísticas.

La app es **consciente del contexto**: cambia su comportamiento según la conexión
(online/offline), la ubicación respecto al gimnasio, si hay una sesión activa y si
existen operaciones pendientes de sincronizar. Incluye **geolocalización**,
**sensor acelerómetro** (agitar el teléfono para iniciar el descanso) y
**almacenamiento local** con cola de sincronización.

### Tecnologías

| Capa | Tecnología |
|---|---|
| Cliente | Ionic 9 + Angular 22 (standalone) + TypeScript 6 |
| Empaquetado móvil | Capacitor 8 (Android) |
| API | Node.js + Express (REST) |
| Base de datos | PostgreSQL remoto (Neon) |
| Autenticación | JWT + sesiones en servidor |
| Almacenamiento local | Capacitor Preferences |
| Plugins nativos | Network, Geolocation, Motion, Haptics, Status Bar, Keyboard |

---

## 2. Arquitectura

```mermaid
flowchart LR
  subgraph Device[Android / APK]
    UI[Ionic Angular UI\nHome / Plan / Start / Stats / Context]
    Services[Servicios Angular]
    Cache[(Capacitor Preferences\ncache + cola sync + sesión)]
    Net[NetworkService]
    Geo[LocationContextService]
    Motion[MotionSensorService]
    UI --> Services
    Services --> Cache
    Services --> Net
    Services --> Geo
    Services --> Motion
  end

  subgraph Server[Express API]
    API[REST /api/*]
    Auth[JWT + sesiones]
    Sec[helmet, rate limit, CORS, no-store]
    API --> Auth
    API --> Sec
  end

  subgraph Cloud[Remoto]
    DB[(Neon PostgreSQL)]
    Media[Catálogo multimedia]
  end

  Services -->|HTTPS + Bearer token| API
  API --> DB
  UI -->|imágenes/clips| Media

  Net -. online/offline .-> UI
  Geo -. at-gym / near-gym / away .-> UI
  Motion -. shake .-> UI
  Cache -. flush al reconectar .-> API
```

### Componentes principales

- **Cliente Angular**: componentes standalone, rutas con guards (`authGuard`, `guestGuard`),
  interceptor que agrega el token Bearer.
- **Persistencia local**: `StorageService` (Capacitor Preferences) guarda sesión, cache por
  usuario y cola de operaciones pendientes.
- **Cache y offline**: `ApiCacheService` cachea las lecturas principales y hace fallback a
  cache cuando la API falla o no hay red.
- **Sincronización**: `OfflineSyncService` encola escrituras y las reintenta al reconectar.
- **Contexto**: `NetworkService` (online/offline), `LocationContextService` (permiso,
  ubicación del gym, distancia y estado), `MotionSensorService` (acelerómetro).
- **Servidor**: Express con rutas REST, autenticación JWT, sesiones en base de datos,
  validaciones y capa de seguridad.

### Comportamiento según contexto

| Contexto | Comportamiento |
|---|---|
| Online | Llamadas normales a la API, datos frescos, flush de pendientes |
| Offline | Lecturas desde cache, barra de estado offline, escrituras clave en cola |
| Reconexión | Flush automático/manual de la cola y actualización de datos |
| En el gym / cerca | Home y Start muestran mensaje contextual para entrenar |
| Lejos o permiso denegado | La app sigue usable; el contexto se marca como no disponible |
| Agitar durante sesión activa | Se inicia el temporizador de descanso (sensor) |

---

## 3. Estructura del proyecto

```
GYM/
├─ src/app/
│  ├─ home/            # Inicio: progreso diario, contexto, peso, rutinas
│  ├─ plan/            # Semana y rutinas (crear/editar/eliminar)
│  ├─ start/           # Sesión activa: series, descanso, sensor shake
│  ├─ stats/           # Racha, volumen, récords, peso corporal
│  ├─ exercises/       # Catálogo multimedia de ejercicios
│  ├─ context/         # Permisos, ubicación del gym, sync manual
│  ├─ routine-edit/    # Edición de rutina
│  ├─ tabs/            # Navegación por pestañas
│  ├─ guards/          # Protección de rutas
│  ├─ interceptors/    # Token Bearer
│  └─ services/        # API, cache, offline, red, ubicación, sensor, storage
├─ server/
│  ├─ index.js         # API Express, auth, seguridad
│  ├─ gym-routes.js    # Rutas de gimnasio (rutinas, workouts, stats...)
│  ├─ db.js            # Pool de PostgreSQL/Neon
│  └─ .env             # Secretos locales (NO se sube a git)
├─ android/            # Proyecto nativo Capacitor
├─ docs/               # Arquitectura, pruebas, guion de video, checklist, este doc
├─ evidence/           # APK y capturas
└─ README.md
```

---

## 4. Funcionalidades y mapeo a la rúbrica

| Requisito | Implementación |
|---|---|
| Ionic + Angular + TypeScript | Ionic 9, Angular 22 standalone, TS 6 |
| Navegación | Pestañas + rutas protegidas + edición de rutina |
| Persistencia local | Capacitor Preferences (sesión, cache, cola) |
| CRUD | Rutinas, semana, entrenamientos, peso corporal, ejercicios |
| Cliente-servidor / REST | Angular HttpClient → Express `/api` |
| Base de datos remota | Neon PostgreSQL |
| Trabajo offline | Cache de lecturas + cola de escrituras clave |
| Recuperación de conexión | Detección de red + barra global + flush al reconectar |
| Multimedia | Catálogo de ejercicios con imágenes/clips |
| Geolocalización | Guardar ubicación del gym y calcular `at-gym / near-gym / away` |
| Sensor | Acelerómetro: agitar para iniciar descanso |
| Comportamiento por contexto | UI y acciones según red, ubicación, sesión y pendientes |
| Manejo de permisos | Ubicación y movimiento: solicitar, verificar y manejar denegación |
| Manejo de errores | Errores de API, offline, sync, permisos, sensor y validaciones |
| Historial Git | Commits descriptivos en `main` |
| APK instalable | Debug APK generado y publicado como Release |
| Video demo | Guion en `docs/demo-video.md` |
| README técnico | `README.md` |
| Diagrama de arquitectura | `docs/architecture.md` y este documento |
| Evidencia de pruebas | `docs/test-evidence.md` |
| Registro de IA | `docs/ai-development-log.md` |

---

## 5. Requisitos e instalación

### Requisitos

- Node.js 20 o superior y npm
- Base de datos PostgreSQL (Neon)
- Para compilar el APK: Android Studio / Android SDK + JDK 17+

### Instalación

```bash
# Dependencias del cliente
npm install

# Dependencias del servidor
cd server
npm install
```

### Variables de entorno (`server/.env`)

```env
DATABASE_URL=postgresql://usuario:clave@host/neondb?sslmode=require
JWT_SECRET=una_clave_larga_y_aleatoria
PORT=3000
# Opcional en producción:
# CORS_ORIGINS=https://tu-dominio.com
```

> `server/.env` nunca se sube a git (está en `.gitignore`).

### Ejecutar en desarrollo

```bash
# Terminal 1: API
npm run server

# Terminal 2: app web
npm start -- --host 0.0.0.0
```

- API: `http://localhost:3000/api`
- Web: `http://localhost:4200`
- Salud de la API: `GET http://localhost:3000/api/health`

---

## 6. Guía de uso de la app

### 6.1 Registro e inicio de sesión

1. Abre la app; si no hay sesión, muestra la pantalla de login.
2. Crea una cuenta o inicia sesión con usuario y contraseña.
3. El token se guarda localmente; las rutas quedan protegidas por guard.

### 6.2 Home (Inicio)

- Muestra el progreso del día y la rutina sugerida.
- **Contexto**: indica si estás en el gym, cerca o lejos, y el estado de conexión.
- Botones: **Set/Update gym location**, **Refresh context**, **Details**, **Exercises**.
- Permite registrar el peso corporal del día (con validación).
- Si hay una sesión activa, aparece **Continue** para retomarla.

### 6.3 Plan (Semana)

- Vista de la semana con las rutinas asignadas a cada día.
- **Create**: crea una rutina (nombre, ejercicios).
- **Use a plan**: carga un plan inicial predefinido.
- Editar/eliminar rutinas (CRUD).
- Requiere conexión para modificar rutinas/semana.

### 6.4 Start (Entrenamiento)

- Lista de rutinas para iniciar; también permite sesión libre.
- Durante la sesión:
  - Agregar series, warm-up y editar peso/reps.
  - Temporizador de descanso con +15s / Skip.
  - **Enable sensor**: activa el acelerómetro; agitar el teléfono inicia el descanso.
  - **Finish**: finaliza y guarda el entrenamiento.
  - **Discard**: descarta la sesión.
- Si estás offline, las acciones de guardar/finalizar se encolan.

### 6.5 Stats (Estadísticas)

- Racha, volumen total y récords.
- Historial de entrenamientos recientes.
- Registro de peso corporal y evolución.

### 6.6 Exercises (Catálogo)

- Buscador de ejercicios con imágenes/clips (multimedia).
- Requiere conexión (dataset grande); muestra mensaje claro si estás offline.

### 6.7 Context & Settings

- **Save current location as gym**: solicita permiso de ubicación y guarda el punto.
- **Refresh location**: recalcula distancia y estado.
- **Clear**: borra la ubicación del gym.
- **Sync now**: fuerza el envío de operaciones pendientes.
- **Request/check sensor permission**: verifica el acelerómetro.
- Muestra estado de red, pendientes de sync y errores de permisos.

### 6.8 Offline y reconexión (demostración)

1. Activa modo avión → aparece la barra offline.
2. Navega por Home/Stats: se usan datos cacheados.
3. Guarda un peso o un cambio de entrenamiento → queda en cola.
4. Desactiva modo avión → la cola se sincroniza automáticamente o con **Sync now**.

---

## 7. API REST

Todas las rutas (excepto salud, auth y catálogo) requieren `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Estado de la API y conexión a Neon |
| POST | `/api/auth/register` | Registro |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Usuario actual |
| POST | `/api/auth/logout` | Cerrar sesión |
| GET | `/api/home` | Datos del inicio |
| GET/POST | `/api/routines` | Listar / crear rutinas |
| GET/PUT/DELETE | `/api/routines/:id` | Ver / editar / eliminar rutina |
| GET/PUT | `/api/week` | Semana de entrenamiento |
| GET/POST | `/api/workouts` | Historial / crear entrenamiento |
| GET | `/api/workouts/active` | Sesión activa |
| PUT | `/api/workouts/:id` | Guardar cambios de sesión |
| POST | `/api/workouts/:id/finish` | Finalizar entrenamiento |
| DELETE | `/api/workouts/:id` | Eliminar entrenamiento |
| GET/POST | `/api/bodyweight` | Historial / registrar peso |
| DELETE | `/api/bodyweight/:id` | Eliminar registro de peso |
| GET | `/api/stats/summary` | Resumen de estadísticas |
| GET | `/api/stats/exercise/:exId` | Progreso por ejercicio |
| GET | `/api/catalog/*` | Catálogo multimedia |
| GET/POST/PUT/DELETE | `/api/exercises` | Ejercicios del usuario (aislados por usuario) |

---

## 8. Seguridad

- Rutas protegidas con **JWT + sesión en servidor**.
- Interceptor agrega el token automáticamente.
- `/api/exercises` está **aislado por usuario** (no se puede leer/borrar datos de otro).
- No existe endpoint público de listado de usuarios.
- `helmet`, `express-rate-limit`, CORS con allowlist y `no-store` en respuestas protegidas.
- Secretos solo en `server/.env` (ignorado por git).
- El APK de debug usa tráfico HTTP hacia la LAN solo para la demo; en producción debe usarse HTTPS.

---

## 9. Pruebas

### Automáticas (última ejecución: 2026-12-05)

| Comando | Resultado |
|---|---|
| `npm run check:server` | PASS |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm test` | PASS — 12 archivos, 17 tests |
| `npx cap sync android` | PASS |
| `gradlew.bat assembleDebug` | PASS — BUILD SUCCESSFUL |

### Manuales (verificadas en dispositivo Android)

- Instalación del APK y arranque.
- Registro / login / logout / login.
- Home con tarjeta de contexto.
- Ubicación del gym con permiso concedido y caso denegado.
- Shake con acelerómetro inicia el descanso.
- Modo avión: barra offline y lecturas cacheadas.
- Escritura offline en cola y sincronización al reconectar.
- CRUD completo (rutinas, entrenamientos, peso).
- Validaciones y mensajes de error.
- Catálogo multimedia online.

Detalle y checklist: `docs/test-evidence.md`.

---

## 10. Compilar el APK

```bash
npm run build
npx cap sync android

# Windows: configurar JDK y SDK
set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
set ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk

cd android
gradlew.bat assembleDebug
```

Salida:

- `android/app/build/outputs/apk/debug/app-debug.apk`
- Copia de entrega: `evidence/openGymTracker-final-debug.apk`

### APK en un teléfono físico

El APK no puede usar `localhost` (apuntaría al propio teléfono). En
`src/environments/environment.prod.ts`, la constante `DEBUG_API_HOST` debe tener la IP
LAN del PC (por ejemplo `192.168.100.11:3000`). El teléfono y el PC deben estar en la
misma red Wi-Fi y la API debe estar encendida.

### Distribución del APK

El APK final pesa ~6.7 MB, por lo que **se incluye en el repositorio** en
`evidence/openGymTracker-final-debug.apk` y se puede subir directamente a la plataforma
de tareas. Para reducir el tamaño se eliminó un video de fondo sin uso (56 MB), se
recomprimió el video del login de 4K a 720p H.264 (~1.2 MB) y se redimensionaron las
imágenes de fondo a 1920 px.

Si se desea, también puede publicarse como asset de un GitHub Release (opcional).

---

## 11. Evidencias

| Evidencia | Ubicación |
|---|---|
| APK | `evidence/openGymTracker-final-debug.apk` |
| Capturas | `evidence/screenshots/` |
| Pruebas | `docs/test-evidence.md` |
| Arquitectura | `docs/architecture.md` |
| Video (guion) | `docs/demo-video.md` |
| Checklist de entrega | `docs/delivery-checklist.md` |

---

## 12. Limitaciones (alcance honesto)

- La sincronización offline está **acotada a acciones clave** (peso corporal y
  guardar/finalizar/eliminar entrenamiento). Rutinas y semana requieren conexión.
- No hay resolución de conflictos distribuida completa.
- El catálogo de ejercicios requiere conexión por el tamaño del dataset.
- No se generó IPA para iOS (máquina Windows, sin Mac/Xcode); el APK es el entregable.
- El APK es de **debug**, no firmado para producción.

---

## 13. Solución de problemas

| Problema | Causa / solución |
|---|---|
| La API responde 500 en `/api/health` | `server/.env` sin `DATABASE_URL` o DB pausada en Neon |
| `JWT_SECRET is missing` | Falta `JWT_SECRET` en `server/.env` |
| El APK no conecta | `DEBUG_API_HOST` con IP incorrecta, red distinta o API apagada |
| El teléfono no abre la web/API | Firewall de Windows bloqueando Node (permitir en red privada) |
| Error de CORS | En producción definir `CORS_ORIGINS` con el origen correcto |
| Gradle falla | Configurar `JAVA_HOME` (JBR de Android Studio) y `ANDROID_HOME` |
| Pantalla sin datos offline | Esa pantalla no se visitó antes online para cachearse |

---

## 14. Registro de desarrollo con IA

Se usó asistencia de IA (OpenCode) para acelerar el desarrollo, con revisión y
verificación humana:

- Endurecimiento de seguridad (auth, rate limit, CORS, helmet, aislamiento por usuario).
- Corrección del aislamiento de `/api/exercises`.
- Traducción de la interfaz a inglés.
- Implementación de servicios de red, cache, offline/sync, ubicación y sensor.
- Integración de UI contextual (Home, Start, Stats, Plan, Context).
- Proyecto Android, permisos y compilación del APK.
- Documentación de entrega.

Verificación realizada: `check:server`, `lint`, `build`, `test`, smoke tests de API,
pruebas de aislamiento entre usuarios y compilación del APK. Detalle en
`docs/ai-development-log.md`.

---

## 15. Guion resumido del video (5–8 min)

1. Intro y stack (20 s).
2. Arquitectura con el diagrama (30 s).
3. Login y CRUD (60 s).
4. Geolocalización + permiso (45 s).
5. Sensor shake + comportamiento contextual (45 s).
6. Offline + reconexión/sync (60 s).
7. Errores y evidencia de pruebas (30 s).
8. Cierre y limitaciones (20 s).

Guion detallado: `docs/demo-video.md`.

---

## 16. Checklist final de entrega

- [x] Código en GitHub (`main`).
- [x] Sin secretos en el repositorio.
- [x] APK compilado y reducido a ~6.7 MB.
- [x] APK incluido en el repositorio (`evidence/openGymTracker-final-debug.apk`).
- [x] README, arquitectura, pruebas, registro de IA, documentación completa y checklist.
- [x] Checklist manual de pruebas marcado como verificado.
- [ ] Capturas en `evidence/screenshots/`.
- [ ] Video demo grabado y subido.

Detalle paso a paso: `docs/delivery-checklist.md`.
