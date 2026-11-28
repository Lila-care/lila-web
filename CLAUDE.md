# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
yarn dev            # Start dev server (Vite HMR, port 5173)
yarn build          # Type-check (tsc -b) + production build
yarn type-check     # tsc -b --noEmit
yarn lint           # ESLint
yarn preview        # Serve the dist/ build locally
yarn test:e2e       # Playwright (starts the dev server itself, see playwright.config.ts)
```

Package manager: yarn 1 (the lockfile is `yarn.lock`; don't introduce npm/pnpm lockfiles).
`@lila-care/*` comes from GitHub Packages (`.npmrc` reads `NODE_AUTH_TOKEN`; the token needs
`read:packages`).

## Environment

- `VITE_API_URL` — backend base URL (ms-lila)
- `VITE_AUTH_DOMAIN`, `VITE_CLIENT_ID`, `VITE_COGNITO_CLIENT_ID`, `VITE_REDIRECT_URI` — Cognito
  OAuth (admin login via Google IdP)
- `VITE_WOMPI_PUBLIC_KEY` / `WOMPI_INTEGRITY_KEY` — Wompi checkout (Colombian payment gateway;
  confirms MRR/subscription amounts are COP)

## Architecture

React 19 + TypeScript + Vite SPA, Tailwind CSS v4, routed with **wouter** (not react-router).
UI primitives come from the published `@lila-care/design-system` package (`^0.3.0`), not local
shadcn copies — check that package's exports before building a new primitive from scratch.

### Routes (`src/App.tsx`)
Single `<Switch>`, three route families:
- **Public landing**: `/` renders `src/Landing/` (static marketing page, no auth, no API calls;
  one component per section + `landingContent.ts`). Figma `fAVj1toZn8nIMNc2GBblKY` node `1089:2`.
  Phone mockups are PNG exports from Figma with the background knocked out to transparent
  (`src/assets/landing/`). `index.css` has unlayered `a:hover{color}` and `a{font-weight:500}`:
  on anchors use `hover:text-*!` / `font-normal!` to win.
- **Account deletion** (`src/DeleteAccount/`): `/eliminar-cuenta`, public page required by Google
  Play; deletion is requested by email.
- **Consumer app** (no auth guard in the router itself): `/hoy`, `/chat`, `/calendario`,
  `/aprende`, `/perfil`, `/perfil/privacidad`, `/login` (`UserLogin.tsx`), `/terms`.
- **Admin** (`src/Admin/`), Cognito-gated: `/admin` (login), `/admin/change-password`,
  `/auth/callback`, and behind `<ProtectedRoute>`: `/admin/dashboard`, `/admin/users`,
  `/admin/reports`, `/admin/forms`, `/admin/plans`, `/admin/notifications`.
  Notificaciones (`NotificationsPage.tsx`, ms-lila `POST /admin/notifications/broadcast`): form →
  "Simular envío" (`dryRun:true`) → separate "Enviar de verdad" behind a confirm dialog; the real
  send unlocks only for a simulation of the exact same data (`payloadSignature`), needs an
  allowlist (1..200 subs) and ≥1 device. A 404 shows an "endpoint not deployed yet" notice. The
  mobile tab bar uses `shortLabel: "Avisos"` (7 tabs don't fit long labels).
  The user detail panel (`UserDetailPanel.tsx`) ends with `UserNotificationSender.tsx`: same
  flow for ONE user (`allowlistUserIds:[userId]`), sharing `useBroadcast`, `NotificationMessageFields`
  and `ConfirmSendDialog`; rendered with `key={userId}` so changing user resets it.

### Auth (`src/auth/`)
- `AuthContext.tsx` — persists Cognito tokens in `localStorage` under keys it exports
  (`TOKEN_KEY`, `ACCESS_TOKEN_KEY`, `REFRESH_TOKEN_KEY`, `EXPIRES_AT_KEY`) so non-hook modules
  (`src/api/*.ts`) can read/write the same storage without needing the hook.
  Manages the current `idToken`/`accessToken` and expiry.
- `ProtectedRoute.tsx` — redirects to `/admin` when unauthenticated.
- `src/api/authFetch.ts` — the `fetch` wrapper every authenticated API call must use. Attaches
  `Authorization: Bearer <idToken>`; on a `401` it does **one** refresh-and-retry via
  `POST /auth/refresh` (de-duplicated across concurrent 401s with an in-flight promise so
  parallel calls don't race the refresh), then force-logs-out and redirects to `/admin` if the
  refresh itself fails. Never call the admin API with a bare `fetch` — use `authFetch`.

### API layer (`src/api/`)
One file per backend domain: `dashboard.ts`, `users.ts`, `forms.ts`, `cycleTracking.ts`,
`lila.ts`, `plans.ts`, `discounts.ts`, `subscribers.ts`, `payments.ts`, plus `authFetch.ts`. Convention per file: TypeScript interfaces that mirror the ms-lila
DTO **exactly** (comments in `dashboard.ts` say this explicitly — "mirror BE contract exactly"),
then plain async functions (`fetchX(token, ...)`) that call `authFetch` and return typed data.
No React Query/SWR — data fetching is done via hooks that hold their own `useState`/`useEffect`.

### Admin v4 (`src/Admin/`)
Figma `fAVj1toZn8nIMNc2GBblKY`: Resumen `1154:238`, Usuarias `1162:331`, Planes y pagos `1162:725`.
Only the 1440 frames exist; below that we keep the rail, the bottom tab bar and stacked rows.
- **Shell**: `AdminLayout` + `AdminNavItem`: light 248px sidebar (`lg+`), 80px rail (`md`), bottom
  tab bar + logout at the end of the content (below `md`). Navigation and role filtering live in
  `adminNav.ts` (`visibleNavGroups`; `shortLabel` for rail/tab bar). Only sections with a real
  route are listed. The user chip takes name/role from the session (`adminUser.ts`).
  `index.css` has an unlayered `a:hover { color }`, so colors go on inner elements, not the link.
  Page primitives: `ledger/AdminPageShell`, `AdminPanel`, `AdminTable`, `adminColumns.ts`.
- **Resumen** (`DashboardPage`): range 7/30/90 (`RangeTabs`), 3 KPIs (`KpiStrip`, `kpiMetrics.ts`,
  compared with `stats.previous`; "—" when there is no base) and `RecentUsersSection`: the 8 latest
  sign-ups (`/admin/dashboard/users?sort=createdAt&order=desc&limit=8&page=1`, not `/recent`, which
  also ranks by activity). `ReportsPage` still uses `RangeSelector`.
- **Usuarias**: tabs Usuarias (`UsersListSection`) / Template (`TemplateSection`). Filters live in
  the query string (`?search&plan&stage&activity&sort&order&page`, `usersFilters.ts`; hooks in
  `useAdminUrl.ts`), 10 per page, CSV of every filtered row via `/admin/dashboard/users/export`
  (no `page`/`limit`: the BE rejects them). The BE filters by the 5 `stage` values only. Show the
  plan from the item's top-level `plan`/`isInvited` (not the detail's `summary.plan`).
- **User detail**: `?user=<userId>` over Resumen or Usuarias. `UserDetailPanel` (radix `Dialog`),
  timeline with `TimelineItem`/`StageMarker`, never chat or answer content.
- **Planes y pagos** (`/admin/plans`): tabs Planes / Descuentos / Suscriptoras (`LedgerTabs`, local
  state). Planes is `PlansOverviewTab` (revenue, distribution, plan table, 5 recent payments; each
  block owns its 4 states). Invited trials are subtracted from `byStatus.active` and each paid
  plan's `activeCount`; Free = `totalUsers` − active (`plansOverview.ts`, `planRows.ts`). The chart
  is "Ingresos cobrados" (approved payments per month, not MRR history). Payments come from
  `src/api/payments.ts`; only Wompi charges, and old rows have no payment method ("—").
  Plans are edited from the row's "Editar" button; the Invited row has none.
- **Plans business rules** (from PR #41): deactivating a plan needs a second "¿Confirmar
  desactivación?" click; only an active `static` discount strikes through a price; Suscriptoras is
  read-only. Discount windows are Colombian calendar days (`bogotaDate.ts`, fixed UTC-5); editing a
  discount PATCHes only changed fields. `useSubscribers` is requested only once its tab opens.
  `PlanPanel`/`DiscountPanel` use `ledger/SidePanel` and confirm unsaved changes on close.
  `plansErrors.ts` maps ms-lila messages to Spanish: raw BE text never reaches the UI.
- **CSV exports**: `useCsvExport` + `csv.ts` (neutralizes spreadsheet formulas).
- **Tokens**: `ledger/ledger-tokens.css` holds tokens and `type-*` utilities (including
  `type-admin-*`) still PENDING design-token-sync approval. Use the `type-` prefix: `cn()` treats
  unknown `text-*` classes as colors. With `@lila-care/design-system` ≥0.4.1 `rounded-sm` is 8px.
- **Assets**: Figma exports in `src/assets/backoffice/` (avoid `/admin/` in asset paths:
  `landing.spec.ts` counts those URLs as API calls).
- **Tests**: `e2e/admin-{dashboard,users-visibility,plans}.spec.ts`, mocks in
  `e2e/support/adminMocks.ts`. Run with `VITE_CLIENT_ID=e2e-test-client-id` (what CI uses).
- `FormsTable.tsx` still builds its own table with `@tanstack/react-table`; there is no shared
  generic `<DataTable>`.
- `FormsPage.tsx`/`FormEditor.tsx`/`FormQuestionBuilder.tsx` — onboarding form builder/editor.
- `dashboardFormat.ts` — pure formatting helpers (`formatDateLong`, `formatCurrency`, `formatCount`,
  `formatPercent`, `formatLastActivity`, `formatShortDate`, `formatCompactCurrency`). No date library dependency (`date-fns`/`dayjs`/etc.) — everything goes
  through native `Intl`/`Date`. Follow this convention for any new formatter instead of adding
  a dependency.
- `Login.tsx`/`ChangePassword.tsx`/`AuthCallback.tsx`/`AdminLayout.tsx` — admin auth shell.

### Testing
Playwright E2E only (`e2e/*.spec.ts`), no unit test runner configured. `playwright.config.ts`
boots the dev server itself (`npm run dev`) against `http://localhost:5173` unless
`PLAYWRIGHT_BASE_URL` is set — don't assume a server is already running when writing tests.

---

## Responsable

- slack_user: @cniebles
- slack_user_id: U08F9MDNE21
