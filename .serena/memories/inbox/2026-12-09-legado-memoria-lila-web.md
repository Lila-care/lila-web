# Legado: memoria-lila-web

Sembrado el 2026-12-09 por seed-legacy.js desde el plugin (`agents/memory/lila-web.md`).
Ya fue curado una vez: la consolidación promueve lo que verifique contra el código sin
esperar confidence:3 y descarta lo que no pueda verificar. De un contrato largo se sacan las
decisiones (→ ADR) y las convenciones; no se promueve entero.

---

# Memoria — lila-web (React + Vite + Tailwind + shadcn/ui + wouter)

Patrones aprendidos de implementaciones anteriores en este proyecto.
El Tech Lead **escribe** aquí al cerrar cada feature. El FE Agent **lee** esto antes de implementar.

---

## Stack específico

- React + TypeScript + Vite SPA
- Tailwind CSS + **shadcn/ui** (componentes en `src/components/ui/`)
- Router: **wouter** (no React Router)
- `@tanstack/react-table` para tablas
- `class-variance-authority` + `clsx` + `tailwind-merge` para composición de clases
- Deployment: AWS Amplify (staging vía `deploy-staging.yml`; no usa Vercel)

## Estructura de rutas (wouter)

```typescript
// App.tsx
<Switch>
  <Route path="/" component={Home} />
  <Route path="/terms" component={Terms} />
  <Route path="/admin/dashboard" component={Admin} />
  <Route path="/admin" component={Login} />
  <Route path="/auth/callback" component={AuthCallback} />
</Switch>
```

- Usar `useLocation` para navegación programática (equivalente a `useNavigate`)
- Usar `useRoute` para leer params de ruta

## Patrones shadcn/ui

- Componentes en `src/components/ui/` — **nunca modificar estos archivos directamente**
- Para customizar: usar las props de variante o crear un wrapper en `src/components/`
- Agregar nuevos componentes: `npx shadcn@latest add <componente>`
- Composición de clases: siempre usar `cn()` de `src/lib/utils.ts` (combina `clsx` + `tailwind-merge`)

```typescript
import { cn } from '@/lib/utils'
// Correcto:
<div className={cn('base-classes', condicional && 'extra-class', props.className)} />
```

## Tablas con TanStack Table

- Definir columnas con `ColumnDef<T>[]` tipado — nunca `any` en el tipo de la fila
- Para columnas de acción: usar `cell: ({ row }) => <ActionsMenu row={row.original} />`
- Paginación: `useReactTable` con `getPaginationRowModel()` si hay >50 filas

## Auth

- Pattern de auth: verificar en `src/Admin/Login.tsx` y `src/Admin/AuthCallback.tsx` antes de implementar nuevo flujo
- El callback de OAuth vive en `/auth/callback` — no romper esta ruta

---

## Errores frecuentes (aprendidos en implementaciones anteriores)

- **Puerto 6000 bloqueado por Chrome** (ERR_UNSAFE_PORT): el api-gateway fue movido al puerto 6100. Si el chat falla con "Failed to fetch", verificar que `VITE_API_URL=http://localhost:6100`.

### [2026-07-01 | confidence:1] Google login → Cognito `invalid_request` (403) por client_id inválido en `.env`
- Causa raíz: `VITE_CLIENT_ID`/`VITE_COGNITO_CLIENT_ID` en `lila-web/.env` apuntaban a un client_id
  (`36u1n9d191q7ond4a7i1a6pcm9`) que no existe en ningún user pool de la cuenta AWS — no era un
  problema de código ni de configuración de Cognito, solo un valor incorrecto en el `.env` local.
- El client_id real y correctamente configurado (Google IdP + `AllowedOAuthFlows: code` + callback
  `http://localhost:5173/auth/callback`) para el dominio `lila-app-dev` (user pool
  `us-east-1_UxFWk3wqz`, ms-lila-dev) es `3j3hkn3aqhq2sfoehs990d5ld3` — el mismo valor que
  `ms-lila/.env` ya usa en `AWS_COGNITO_CLIENT_ID`.
- Prevención: ante un `invalid_request`/403 del hosted UI de Cognito, verificar primero con
  `aws cognito-idp describe-user-pool-client --user-pool-id <pool> --client-id <id> --profile betty`
  si el client_id del `.env` existe realmente antes de sospechar de la config de Google IdP o del
  redirect URI — en este caso ambos ya estaban bien, solo el client_id estaba mal.
- Riesgo del patrón: `VITE_CLIENT_ID` y `VITE_COGNITO_CLIENT_ID` son dos nombres de env var
  distintos para el mismo valor — propenso a que se actualice uno y no el otro. Candidato a
  consolidar en una sola variable en un refactor futuro (fuera de alcance del fix).
- Evidencia: #lila-login-cognito-client-id-fix

### [2026-07-02 | confidence:1] Banner de chat muestra "Guest" tras un login exitoso (stale context, no reload)
- Causa raíz: `AuthProvider` (`src/auth/AuthContext.tsx`) envuelve todo el `<Switch>` en `App.tsx`
  y nunca se remonta durante la navegación SPA. Su `token`/`email`/`name` se leían de
  `localStorage` una sola vez, en un `useEffect(() => {...}, [])` que corre solo al montaje.
  `Login.tsx`, `AuthCallback.tsx` y `ChangePassword.tsx` escribían el token con
  `localStorage.setItem(TOKEN_KEY, ...)` y navegaban con `navigate()` de wouter (sin reload) —
  el contexto nunca se enteraba del nuevo token, así que `AccountBanner` seguía mostrando
  "Guest" hasta un refresh manual de página.
- Fix: se agregó `login(token: string)` al contexto (`AuthContext.tsx`) que escribe
  `localStorage` **y** actualiza el estado React en la misma llamada; los tres puntos de
  entrada de auth ahora llaman `useAuth().login(token)` en vez de `localStorage.setItem`
  directo.
- Prevención: cualquier provider de contexto que lea de `localStorage` en un `useEffect([])`
  y viva por encima del router es sospechoso de este mismo bug si existe más de un lugar en
  el código que escribe esa misma key — verificar que todos esos puntos de escritura pasen
  por un setter del contexto, nunca por `localStorage.setItem` directo.
- Verificado en browser: login simulado vía `/auth/callback` con SPA nav (sin reload) — el
  banner pasa de "Guest" a nombre + iniciales inmediatamente.

### [2026-07-02 | confidence:1] Login con Google no trae email/name/picture — el FE pedía solo `scope=openid`
- Causa raíz: `handleGoogleLogin` en `Login.tsx` y `UserLogin.tsx` armaba la URL de
  `/oauth2/authorize` con `scope: "openid"` únicamente. El App Client de Cognito y el
  Google Identity Provider (definidos en `ms_users/serverless.yml` — infra compartida,
  el servicio `ms_users` en sí está deprecado pero sus recursos de CloudFormation siguen
  siendo los reales) ya permiten `AllowedOAuthScopes: [email, openid, profile]` y mapean
  `email`/`name`/`picture` desde Google (`AttributeMapping`) — el problema era 100% FE, no
  de configuración de Cognito ni de Google IdP.
- Con scope OIDC, Cognito solo incluye en el ID token los claims correspondientes a los
  scopes efectivamente solicitados en el `/oauth2/authorize`, sin importar qué atributos
  tenga mapeados el User Pool — pedir de menos silenciosamente vacía el token, no da error.
- Fix: `scope: "openid"` → `scope: "openid email profile"` en ambos entry points.
- Prevención: si un login federado (Google/otro IdP) no trae los claims de perfil
  esperados en el ID token, verificar primero el `scope` solicitado en la URL de
  `/oauth2/authorize` del lado FE antes de sospechar de `AttributeMapping`/IdP config —
  el decoded token de un access token (`token_use: "access"`) NUNCA trae email/name/picture
  aunque el scope esté bien pedido; solo el ID token los carga.
- Nota aparte (no bug de código): en devtools, distintas apps del workspace que corren en
  `localhost:5173` (lila-web y legendary-disco-fe) comparten el mismo origin y por ende el
  mismo `localStorage` — claves como `accessToken`/`idToken`/`refreshToken`/`userId` no son
  de lila-web (que usa una sola key `lila_id_token`), son leftovers de la otra app. Antes de
  diagnosticar un token raro en devtools, confirmar primero qué key usa el proyecto actual.
- Evidencia: sesión 2026-07-02, banner de correo/logout + fix de scope.

### [2026-07-02 | confidence:1] Botón "Guest" del banner no era clickeable (div/span estático, sin onClick)
- Causa raíz: en `AccountBanner.tsx`, la rama `!isAuthenticated` renderizaba un `<div>` con
  `<span>Guest</span>` sin ningún elemento interactivo — no había forma de iniciar sesión
  desde el sidebar para un usuario que ya tenía cuenta.
- Fix: se convirtió ese bloque en un `<button>` con `onClick={() => navigate("/login")}`
  usando `useLocation` de `wouter` — mismo patrón que `LoginGateModal.tsx` (`navigate('/login')`
  hacia `UserLogin.tsx`, login OAuth de Google/Cognito ya existente). Sin cambios de BE.
- Prevención: cualquier estado "vacío"/"no autenticado" en este proyecto que muestre texto
  estático como "Guest" o similar es candidato a necesitar un CTA — verificar si hay una
  acción esperada (login, upgrade, etc.) antes de asumir que un `<span>` es intencional.
- Verificado en browser: click en "Guest" (unauthenticated, token limpiado de localStorage)
  navega a `/login` y renderiza "Continuar con Google".

### [2026-07-19 | confidence:1] Hook compartido que hace `if (!token) { setLoading(false); return }` produce `summary: null` — no confundir con "objeto con campos en null"
- Causa raíz: al implementar `ResumenPerfilCard` (Calendario) sobre el `usePeriodSummary` extraído
  de `usePerfil.ts`, el chequeo de estado vacío fue escrito como
  `summary?.lastPeriod === null && summary?.cycle === null && summary?.activePeriod === null` —
  esto asume que `summary` siempre es un objeto (como lo es para un usuario autenticado sin
  `PeriodFacts`, donde el BE devuelve los 3 campos en `null`). Pero para un **guest sin token**
  (`/calendario` no está detrás de `ProtectedRoute` — un guest entra directo), el hook nunca
  llama a `getPeriodSummary` y `summary` queda en el valor inicial `null` (el objeto entero, no
  sus campos) — `summary?.lastPeriod` es `undefined`, no `null`, así que el chequeo daba `false`
  y el componente caía al branch de datos, mostrando fallbacks rotos por campo ("Sin datos",
  "días" sin número) en vez del empty state con CTA.
- Encontrado en verificación manual en browser (no por los tests Playwright — todos los tests
  nuevos seedeaban un token con `seedAuthToken`, ninguno cubría el flujo guest real).
- Fix: `isEmpty = !summary || (summary.lastPeriod === null && ...)`. Test de regresión agregado:
  `e2e/cycle-tracking.spec.ts` → "usuaria guest (sin token) también ve el estado vacío" (sin
  `seedAuthToken`, sin mockear `/lila/agent/me`/`/lila/conversations` ya que ninguno se pide en
  `/calendario`).
- Regla general: cualquier hook de este proyecto que gatee su fetch en `if (!token) return` deja
  el estado de datos en su valor inicial (`null`/`[]`) en vez de un objeto con campos en `null` —
  un chequeo de "empty state" que solo mira campos internos (`obj?.campo === null`) sin cubrir
  también "el objeto entero es null/undefined" es sospechoso de este mismo bug. Como varias rutas
  de `lila-web` (`/calendario`, `/hoy`, `/aprende`) no están detrás de `ProtectedRoute` y sirven
  tanto a guests como a usuarios autenticados, cualquier feature nueva en esas rutas necesita un
  test explícito sin `seedAuthToken`, no solo los casos con token.
- Evidencia: #lila-web-calendario-resumen-perfil

### [2026-07-02 | confidence:1] Card de error fugaz tras login — doble `POST /oauth2/token` por StrictMode
- Causa raíz: el `useEffect` de `AuthCallback.tsx` que intercambia el authorization code de
  Cognito por tokens no tenía guard contra reinvocación. `StrictMode` (activo en `main.tsx`)
  invoca los efectos dos veces en dev, y `login`/`navigate` son funciones no memoizadas en el
  array de dependencias — el código de Cognito es de un solo uso, así que el segundo intercambio
  siempre falla con `invalid_grant`. Si esa respuesta fallida resuelve antes que la exitosa, el
  usuario ve la card "Error al iniciar sesión" por unos instantes antes del redirect a `/chat`.
- Fix: guard `hasRunRef = useRef(false)` al inicio del efecto — el intercambio (+ `migrateGuest`)
  corre una sola vez por montaje, sin importar StrictMode ni re-renders. `StrictMode` no se tocó.
- Efecto colateral relacionado: el 404 de `POST /lila/guest/migrate` (`Guest not found`, BE
  correcto — un guest cookie puede existir sin registro server-side si nunca chateó como guest)
  se repetía 2-3 veces por el mismo doble/triple disparo del efecto, sumando ruido a la consola.
  Se ajustó el `.catch` para no loguear ese 404 esperado.
- Ver patrón general (no solo de este bug): `agents/memory/qa-findings.md` — "useEffect no
  idempotente + StrictMode".
- Test de regresión: `lila-web/e2e/auth-callback.spec.ts` (Playwright, único test runner del
  proyecto) — mockea el token endpoint, cuenta invocaciones (`toBe(1)`), asegura que la card de
  error nunca aparece. Confirmado que falla sin el guard y pasa con él.
- Evidencia: #lila-web-auth-callback-double-exchange

---

## Decisiones de arquitectura registradas

<!-- Formato: - [FECHA] Decisión: <qué> | Motivo: <por qué> -->

- [2026-07-01] Decisión: Quality Gate hooks (`agents/hooks/quality-gate.sh`) mapeado en
  `agents/hooks/structure-rules.json` con patterns propios de lila-web | Motivo: extender el
  gate bloqueante de estructura (Checklist B de la skill `savia:code-quality-gate`), antes
  solo cubría legendary-disco*/ea-backend | Nota: lila-web es feature-folder based
  (`src/Admin/`, `src/Chat/`, `src/Home/`, `src/Terms/` en PascalCase), no layer-based como
  legendary-disco-fe/terra-azul (`src/services/`, `src/hooks/`) — los patterns reflejan eso,
  no los reutilices para otro proyecto sin verificar primero

- [2026-07-19] Decisión: `.claude/agents/subagents/designer.md` extendido con una sección "Design System — Lila
  Web" (paleta #9B72C8/#3D2B50/#FAF6F0, Playfair Display + Inter, radios rounded-2xl/3xl,
  lucide-react) grounded en el código real (`Sidebar.tsx`, `CycleCard.tsx`, `phaseInfo.ts`,
  `index.css`) | Motivo: antes el Designer solo cubría Precision Curator y `tech-lead.md`
  indicaba saltarlo para lila-web; el usuario pidió extenderlo en vez de saltar la revisión de
  diseño para este feature (Resumen de perfil en Calendario) | Nota: esa sección explícitamente
  **no cubre** el panel admin de `src/Admin/` (usa primitivos shadcn/ui con su propio set de
  tokens semánticos en `index.css` — `--primary: #7e3565`, distinto del purple de marca
  `#9B72C8` que usan las pantallas de la usuaria) — no mezclar ambos sistemas en una futura
  validación/auditoría
