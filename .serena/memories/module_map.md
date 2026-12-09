# module_map

Una SPA; rutas en `src/App.tsx` (un solo `<Switch>`). Cada familia vive en su carpeta de `src/`:

| Carpeta | Rutas | Qué |
|---|---|---|
| `Landing/` | `/` | Landing de marketing estática (un componente por sección + `landingContent.ts`; sin auth ni llamadas a la API); con sección de descarga (KAN-166); el formulario de invitación a la prueba de Android (KAN-203) también cuelga de la web pública |
| `DeleteAccount/` | `/eliminar-cuenta` | Página pública que exige Google Play; el borrado se pide por correo |
| `EmailCampaign/` | `/feedback`, `/baja` | Páginas públicas de la campaña de correo «nueva versión» |
| `Hoy/`, `Chat/`, `Calendario/`, `Aprende/`, `Perfil/`, `Home/`, `UserLogin.tsx`, `Terms/` | `/hoy`, `/chat`, `/calendario`, `/aprende`, `/perfil`, `/login`, `/terms` | App de consumo (sin guard en el router) |
| `Admin/` | `/admin/*` | Panel con Cognito detrás de `<ProtectedRoute>`: dashboard, usuarias (con panel de detalle y envío de notificación a una usuaria), planes (y características por plan), formularios, contenido «Aprende» con flujo de revisión médica, notificaciones (difusión), respuestas del correo, descuentos |
| `auth/` | — | `AuthContext` (tokens en `localStorage`), `ProtectedRoute` |
| `api/` | — | Un archivo por dominio del backend (`dashboard`, `users`, `forms`, `cycleTracking`, `lila`, `plans`, `discounts`, `subscribers`, …) más `authFetch.ts` |
| `components/`, `lib/`, `assets/` | — | Piezas compartidas, utilidades y recursos (los mockups de teléfono de la landing son PNG exportados de Figma con fondo transparente) |

`e2e/*.spec.ts`: Playwright por área (`admin-*`, landing, etc.). Figma de la landing: archivo `fAVj1toZn8nIMNc2GBblKY`, nodo `1089:2`. El detalle de cada pantalla de admin está en la sección «Admin dashboard» de `CLAUDE.md`.
