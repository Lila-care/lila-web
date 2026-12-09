# Legado: qa-findings

Sembrado el 2026-12-09 por seed-legacy.js desde el plugin (`agents/memory/qa-findings.md`).
Ya fue curado una vez: la consolidación promueve lo que verifique contra el código sin
esperar confidence:3 y descarta lo que no pueda verificar. De un contrato largo se sacan las
decisiones (→ ADR) y las convenciones; no se promueve entero.

---

### [2026-07-02 | lila-web | confidence:1] `useEffect` no idempotente + StrictMode → doble intercambio de código OAuth de un solo uso
- Causa raíz: un `useEffect` que dispara una llamada de red **no idempotente** (intercambio de
  authorization code por tokens en Cognito, de un solo uso) sin guard `useRef` contra reinvocación.
  `React.StrictMode` (dev) invoca los efectos dos veces, y si además el array de dependencias
  incluye funciones no memoizadas de un context (`login`/`navigate`), un re-render antes de
  completar la navegación puede volver a disparar el efecto completo. El segundo intercambio
  falla con `invalid_grant`; si esa respuesta resuelve antes que la ganadora, el usuario ve una
  card de error fugaz antes del redirect exitoso.
- Check preventivo: cualquier `useEffect` que llame una API no idempotente (exchange de código
  OAuth, creación de recursos, migraciones) necesita un guard `hasRunRef = useRef(false)` al
  inicio del efecto (`if (hasRunRef.current) return; hasRunRef.current = true;`) — no confiar en
  que el array de dependencias solo cambia una vez, ni asumir que StrictMode solo afecta el dev
  server sin consecuencias visibles.
- Evidencia: #lila-web-auth-callback-double-exchange

### [2026-07-01 | lila-web | confidence:1] Cognito hosted UI `invalid_request`/403 por client_id que no existe en la cuenta
- Causa raíz: env var de FE (`VITE_CLIENT_ID`) con un client_id de Cognito que nunca existió o fue
  borrado — no un error de código ni de config de Cognito (IdP/callback/OAuth flow ya estaban bien)
- Check preventivo: antes de tocar código en un bug de login OAuth, correr
  `aws cognito-idp describe-user-pool-client --user-pool-id <pool> --client-id <id> --profile betty`
  para confirmar que el client_id del `.env` existe y coincide con el que tiene el IdP/callback URL
  esperados — evita perder tiempo revisando la lógica del componente cuando el problema es un dato
  de config
- Evidencia: #lila-login-cognito-client-id-fix

---
