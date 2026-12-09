# Lila Web — Core

SPA de **Lila Care** con tres familias de rutas en un solo `<Switch>` (`src/App.tsx`): sitio público (landing en `/`, `/eliminar-cuenta`, páginas del correo `/feedback` y `/baja`, formulario de invitación a la prueba de Android), app de consumo (`/hoy`, `/chat`, `/calendario`, `/aprende`, `/perfil`, `/login`, `/terms`) y **admin** (`/admin/*`, con Cognito). Backend: `ms-lila` (`VITE_API_URL`). React + TypeScript + Vite + Tailwind v4 + wouter; yarn 1; solo Playwright.

For routes, the admin area, the API layer and where each page lives, read `mem:module_map`.
For libraries, versions and what is deliberately NOT used, read `mem:tech_stack`.
For dev/build/test commands and the GitHub Packages token, read `mem:suggested_commands`.
For what "done" means (gates, E2E, CLAUDE.md sync, git), read `mem:task_completion`.
For graph hygiene (inbox, confidence, promotion), read `mem:memory_maintenance`.

## Non-obvious invariants
- Router: **wouter**, no react-router. Toda llamada autenticada pasa por `src/api/authFetch.ts` (un solo refresh-y-reintento ante 401, deduplicado; si el refresh falla, logout y redirección a `/admin`): nunca `fetch` pelado contra la API de admin.
- `src/api/*.ts`: un archivo por dominio del backend, con interfaces que **replican el DTO de ms-lila exactamente** y funciones `fetchX(token, …)`. Sin React Query/SWR: el estado de datos vive en hooks con `useState`/`useEffect`.
- Las primitivas de UI salen del paquete `@lila-care/design-system`; revisar sus exports antes de crear una desde cero. Formatters con `Intl`/`Date` nativos, sin dependencias nuevas.
- Los tokens de Cognito van en `localStorage` bajo las claves que exporta `AuthContext` (`TOKEN_KEY`, `ACCESS_TOKEN_KEY`, `REFRESH_TOKEN_KEY`, `EXPIRES_AT_KEY`).
- Difusión de notificaciones (admin): primero «Simular envío» (`dryRun`), y el envío real solo se desbloquea con la simulación del mismo payload (`payloadSignature`), una allowlist de 1 a 200 usuarias y al menos un dispositivo.
- Solo yarn: no introducir lockfiles de npm/pnpm. `@lila-care/*` viene de GitHub Packages (`.npmrc` lee `NODE_AUTH_TOKEN`, con permiso `read:packages`).
- El `.env` está **versionado** y solo tiene identificadores públicos `VITE_*`; ningún secreto va ahí ni en ninguna variable `VITE_*`.
- `CLAUDE.md` es la spec detallada; si contradice la memoria, gana `CLAUDE.md`, con una salvedad: dice «React 19» y design system `^0.3.0`, pero `package.json` declara React `^18.3.1` y `@lila-care/design-system` `^0.4.1` (verificado el 9-dic-2026).
