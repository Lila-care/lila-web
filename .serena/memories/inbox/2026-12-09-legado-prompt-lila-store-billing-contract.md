# Legado: prompt-lila-store-billing-contract

Sembrado el 2026-12-09 por seed-legacy.js desde el plugin (`agents/prompts/lila-store-billing-contract.md`).
Ya fue curado una vez: la consolidación promueve lo que verifique contra el código sin
esperar confidence:3 y descarta lo que no pueda verificar. De un contrato largo se sacan las
decisiones (→ ADR) y las convenciones; no se promueve entero.

---

# Contrato Técnico — Premium con StoreKit (iOS) y Play Billing (Android)

> Estado: **BORRADOR v2, pendiente de aprobación** (Approval Gate del TL). No se delegó nada.
> v2: la verificación de tiendas y el procesamiento de eventos quedan detrás de puertos (§2.7) para
> moverlos al gateway `savia-payments` sin tocar la app ni los endpoints del cliente. Contrato del
> gateway: `agents/prompts/savia-payments-gateway-contract.md`.
> Proyectos: `ms-lila/` (BE) · `lila_client/` (mobile, KMP) · `lila-web` (sin cambios; sigue con Wompi)
> Motivo: App Store 3.1.1 y Play Payments exigen compra in-app (IAP / Play Billing) para desbloquear
> funciones digitales (Aprende, límites de chat, etc.). Hoy la app cobra con Wompi (WebView).

## 0. Decisiones de producto (bloquean la implementación)

| # | Decisión | Recomendación |
|---|---|---|
| D1 | Renombrar identificadores (ya no es "demo"). iOS hoy `com.lilacare.lilademo`; Android hoy `org.lila_care.lila_demo` (**inmutable** una vez creada la app en Play y sus productos) | **CONFIRMADA (2026-10-22):** ambos `com.lilacare.lila`; Android nunca se subió a Play Console, así que el `applicationId` se cambia sin costo. El renombre en `lila_client` (pbxproj, Appfile, Firebase, CI) es trabajo del `mobile-agent`, no de la fase 1 de `ms-lila`; `ms-lila` lee el bundle id/package de configuración (SSM), no lo hardcodea. iOS = app nueva en App Store Connect (pierde historial de TestFlight) + nuevo `GoogleService-Info.plist`, `Appfile`, `project.pbxproj` y secretos de CI. Android = solo `applicationId` + nuevo `google-services.json`; el package Kotlin no se renombra. Hacerlo **antes** de crear productos IAP en ambas tiendas |
| D2 | Precios por tienda (COP). Las tiendas retienen 15–30 %; Wompi no | Definir precio IAP; si es igual al de Wompi, el margen baja |
| D2b | Comisiones: el IAP no modifica la tarifa de Wompi (canales separados; Wompi solo cobra sobre pagos web). En IAP cobran las tiendas: Apple 30 % (15 % con Small Business Program o desde el 2.º año de una suscripción) y Google 15 % en suscripciones. Valores a confirmar en cada consola; tarifa real de Wompi por confirmar | Inscribirse al Small Business Program de Apple antes del primer cobro; revisar IVA/retención con contador |
| D3 | Códigos de descuento / promos de Wompi **no existen** en IAP | Ocultar el campo de código en mobile. Promos futuras = Offer Codes (Apple) / promo codes (Google) |
| D4 | Suscriptoras actuales vía Wompi (web) | Mantienen acceso; mobile las muestra como "Premium activo" sin vender nada por fuera de la tienda (Apple 3.1.3(b) multiplataforma) |
| D5 | Wompi en mobile | Se **retira** del flujo iOS y Android. Código Wompi de mobile queda sin uso (borrar en un PR aparte) |
| D6 | Alternativa SDK (RevenueCat) | **Resuelta:** no se usa. La verificación de tiendas va primero en `ms-lila` (modo `inprocess`) y luego en el gateway `savia-payments` (modo `gateway`), opción B del análisis de pagos |

## 1. Prerrequisitos manuales (no automatizables, responsable: dueño de cuentas)

**Apple (App Store Connect)**
- Acuerdo **Paid Apps** firmado + datos bancarios y fiscales (Colombia) completos.
- Suscripción: *Subscription Group* "Lila Premium" + producto(s) auto-renovables (ID p. ej. `com.lilacare.lilademo.premium.monthly`), precio COP, localización es-CO, **screenshot de la pantalla de compra** para review.
- Llave de App Store Connect API para IAP (In-App Purchase key: Key ID, Issuer ID, `.p8`) → SSM.
- URL de App Store Server Notifications V2 (prod y sandbox) apuntando a ms-lila.

**Google (Play Console)**
- Perfil de pagos / merchant account activo.
- Suscripción `premium` con *base plan* mensual (auto-renovable), precio COP.
- Service account con permiso "Ver información financiera / Administrar pedidos" vinculada en *API access* → JSON → SSM.
- Tema Pub/Sub + suscripción **push** de Real-time developer notifications (RTDN) hacia ms-lila.
- Testers de licencia (cuentas Gmail) para pruebas.

## 2. ms-lila — cambios

### 2.1 Modelo (DynamoDB, atributos planos, sin JSON anidado)

`LilaSubscription` (`subscription-dynamo.service.ts`):
- `source`: ampliar a `"paid" | "admin_trial" | "apple_iap" | "google_play"` (`"paid"` = Wompi, sin renombrar).
- Nuevos atributos (solo si `source` es de tienda; `null` en el resto):
  `storeProductId: string`, `storeOriginalTransactionId: string` (Apple `originalTransactionId` / Google `purchaseToken`), `storeEnvironment: "production" | "sandbox"`, `storeAutoRenew: boolean`, `storeLastEventAt: string`.
- `wompiPaymentSourceId` queda `null` para tienda (no entra al GSI de renovación Wompi).

Ítems nuevos (misma tabla, sin Scan):
- **Vínculo de transacción**: `pk=LILA_STORE_TXN#<provider>#<id>` → `{ userId }`. Resuelve el userId desde un webhook en O(1) y garantiza que una compra no se ligue a dos cuentas (conflicto → 409 `STORE_PURCHASE_LINKED_TO_OTHER_ACCOUNT`).
- **Idempotencia de eventos**: `pk=LILA_STORE_EVENT#<provider>#<notificationId>` con TTL de 30 días.
- `LilaPayment`: agregar `provider: "wompi" | "apple" | "google"` (default `wompi` en filas existentes).

`LilaPlan` (+ `plan.dto.ts`, admin POST/PATCH): `appleProductId?: string`, `googleProductId?: string`, `googleBasePlanId?: string`. Se exponen en `GET /subscription/plans` (no son secretos).

### 2.2 Endpoints

| Método y ruta | Auth | Request | Response | Errores |
|---|---|---|---|---|
| `POST /subscription/store/apple/verify` | sí | `{ signedTransaction: string }` (JWS de StoreKit 2) | `SubscriptionMeDto` | 400 JWS inválido · 409 `ALREADY_SUBSCRIBED` (activa por otro proveedor) · 409 `STORE_PURCHASE_LINKED_TO_OTHER_ACCOUNT` · 422 `UNKNOWN_PRODUCT` |
| `POST /subscription/store/google/verify` | sí | `{ productId: string, purchaseToken: string }` | `SubscriptionMeDto` | idem; además hace `acknowledge` si está pendiente |
| `POST /webhooks/apple` | público (firma JWS) | Server Notification V2 `{ signedPayload }` | 200 vacío | 400 firma inválida |
| `POST /webhooks/google` | público (token OIDC de Pub/Sub) | Envelope Pub/Sub (RTDN) | 200/204 | 401 token inválido |
| `GET /subscription/me` | sí | — | `SubscriptionMeDto` + `subscription.billingProvider: "wompi" \| "apple" \| "google" \| "admin" \| "none"` | — |
| `POST /subscription/cancel` · `/reactivate` | sí | — | — | **409 `MANAGED_BY_STORE`** si el proveedor es tienda (la cancelación se hace en Ajustes de la tienda) |

Notas:
- Verify Apple: validar cadena de certificados (App Store Server Library oficial de Node), `bundleId`, `environment`; consultar estado vigente con App Store Server API; vincular por `appAccountToken` = UUID v5 derivado del `userId` (el cliente lo envía al comprar) — rechazar si no coincide.
- Verify Google: `purchases.subscriptionsv2.get`; vincular por `obfuscatedExternalAccountId` = hash del `userId` (el cliente lo envía al comprar).
- Verify es **idempotente** (restaurar compras reusa este endpoint).
- `checkout-quote`, `checkout`, `confirm-widget-payment` mantienen el 409 si ya hay suscripción `active` (cubre cruce de proveedores).

### 2.3 Máquina de estados (webhooks → `SubscriptionStatus`)

> v2: esta tabla se implementa **una sola vez**, sobre el tipo `PaymentEvent` v1 del gateway
> (`savia-payments-gateway-contract.md` §2 y §4), en `PaymentEventApplier` (§2.7). Los webhooks
> propios de `ms-lila` (modo `inprocess`) traducen la notificación de Apple/Google a un `PaymentEvent`
> y llaman al mismo aplicador que usará el receptor del gateway. La columna "Resultado" de abajo
> equivale a `resultingStatus` del evento.

| Evento Apple (V2) | Evento Google (RTDN) | Resultado |
|---|---|---|
| `SUBSCRIBED`, `DID_RENEW`, `OFFER_REDEEMED` | `PURCHASED`, `RENEWED`, `RECOVERED`, `RESTARTED` | `active`, `currentPeriodEnd` = expiración, `cancelAtPeriodEnd=false` |
| `DID_CHANGE_RENEWAL_STATUS` (auto-renew off) | `CANCELED` | `active` + `cancelAtPeriodEnd=true` |
| `DID_FAIL_TO_RENEW` (en gracia/reintento) | `IN_GRACE_PERIOD`, `ON_HOLD` | `past_due` |
| `EXPIRED`, `GRACE_PERIOD_EXPIRED` | `EXPIRED` | `canceled` |
| `REFUND`, `REVOKE` | `REVOKED` | `canceled` inmediato |

Siempre se re-lee el estado autoritativo a la API de la tienda antes de escribir (la notificación solo dispara la sincronización). Eventos desordenados: ignorar si `eventTime` < `storeLastEventAt`.

### 2.4 Renovación y reconciliación
- `subscription-renewal.service.ts`: **no tocar** suscripciones de tienda (no tienen `wompiPaymentSourceId`; hoy el cron las pasaría a `past_due` por error → agregar guard explícito `source ∈ {apple_iap, google_play}` → skip).
- Job de reconciliación (EventBridge, diario): re-verificar suscripciones de tienda con `currentPeriodEnd` vencido o a <24 h para cubrir webhooks perdidos.
- Entitlements: sin cambios (`EntitlementsService` ya deriva del `status`).

### 2.5 Configuración y secretos (solo nombres; valores en SSM, nunca en repo)
`/ms-lila/{stage}/apple-iap-key-id`, `apple-iap-issuer-id`, `apple-iap-private-key`, `apple-bundle-id`, `apple-app-id`, `google-play-package-name`, `google-play-service-account-json`, `google-pubsub-audience`, `google-pubsub-service-account-email`. Registrar en `serverless.yml` igual que los de Wompi; permisos IAM ya cubren `/ms-lila/*`.

### 2.7 Costura hacia el gateway (v2): puertos, modos y migración

**Regla:** el controlador del cliente (`/subscription/store/*/verify`), `SubscriptionService` y los
entitlements **no saben** si la verificación ocurre dentro de `ms-lila` o en `savia-payments`.

**Archivos (`ms-lila/src/subscription/store/`)**

| Archivo | Rol |
|---|---|
| `payment-event.ts` | Copia del tipo `PaymentEvent` v1 del gateway (sin lógica). Una prueba valida ejemplos contra `contract/payment-event.v1.schema.json` copiado al repo |
| `store-billing.port.ts` | `interface StoreBillingPort { verifyApple(userId, signedTransaction): Promise<StoreSubscriptionState>; verifyGoogle(userId, productId, purchaseToken): Promise<StoreSubscriptionState> }` + token DI `STORE_BILLING` |
| `inprocess/apple.adapter.ts`, `inprocess/google.adapter.ts` | Fase 1: App Store Server Library y Google Play Developer API **dentro** de `ms-lila`; crean el vínculo `LILA_STORE_TXN#…` y devuelven `StoreSubscriptionState` (mismo shape que el gateway) |
| `inprocess/apple-notification.mapper.ts`, `inprocess/google-rtdn.mapper.ts` | Traducen notificación → `PaymentEvent` según la tabla del gateway §4 |
| `gateway/gateway-store-billing.adapter.ts` | Fase 2: implementa el puerto llamando a `POST {GATEWAY_URL}/v1/store/{apple\|google}/verify` con `x-api-key`. **En la fase 1 solo existe el archivo con la interfaz y un test de contrato con HTTP simulado; no se activa** |
| `payment-event-applier.service.ts` | `apply(event: PaymentEvent): Promise<void>`. Única implementación de la máquina de estados (§2.3): deduplica por `eventId`, descarta eventos con `providerEventTime` anterior al último aplicado, escribe `LilaSubscription` y `LilaPayment`, respeta el guard "no cruzar proveedores" |
| `payment-events.controller.ts` | `POST /internal/payments/events`: verifica `X-Savia-Signature` (HMAC, ventana 300 s, dos secretos) y llama al aplicador. **Responde 404 mientras `STORE_BILLING_MODE=inprocess`** |
| `inprocess/apple-webhook.controller.ts`, `inprocess/google-webhook.controller.ts` | `POST /webhooks/apple` y `/webhooks/google` de la fase 1; solo existen en modo `inprocess` |

**Modos** (variable `STORE_BILLING_MODE`: `inprocess` | `gateway`, por stage):
- `inprocess` (fase 1): `STORE_BILLING` = adaptadores locales; webhooks de Apple/Google apuntan a `ms-lila`.
- `gateway` (fase 2): `STORE_BILLING` = `GatewayStoreBillingAdapter`; los controladores `/webhooks/apple|google` devuelven 404; `/internal/payments/events` activo. El vínculo transacción→usuaria lo gobierna el gateway (`ms-lila` conserva `storeOriginalTransactionId` solo como dato informativo en la suscripción).

**Variables nuevas** (nombres; valores en SSM): `STORE_BILLING_MODE`, `GATEWAY_URL`, `GATEWAY_API_KEY`, `PAYMENT_EVENTS_SECRET_A`, `PAYMENT_EVENTS_SECRET_B`.

**Wompi de Lila (sin cambios de comportamiento en fase 1):** `WompiService` y `/webhooks/wompi` siguen igual. Las **referencias nuevas** pasan de `sub-initial-<userId>-<ts>` a `lila-<userId>-<ts>` (el gateway enruta ambos prefijos; las cotizaciones ya emitidas siguen válidas hasta que expiren). En fase 2 `ms-lila` consume `payment.*` desde el gateway y se retira `/webhooks/wompi`.

**Migración de modo `inprocess` a `gateway` (fase 2c)**
1. Gateway en `staging` con las llaves de Apple/Google cargadas.
2. Script de `ms-lila` exporta los `LILA_STORE_TXN#…` y los envía a `POST /v1/admin/links/import`; el gateway informa conflictos.
3. En `staging`: `STORE_BILLING_MODE=gateway`; se mueven las URLs de notificaciones en App Store Connect (sandbox) y la suscripción Pub/Sub (de prueba) al gateway; compra de prueba de extremo a extremo.
4. Repetir en `prod` en una ventana de poca actividad. **Rollback:** volver `STORE_BILLING_MODE=inprocess` y restaurar las URLs de las consolas; los vínculos siguen también en `ms-lila`.
5. Una semana después se eliminan los adaptadores `inprocess` y sus controladores.

**Lo que NO cambia al migrar:** endpoints del cliente, DTOs (`SubscriptionMeDto`, `billingProvider`), la app móvil, los entitlements y la regla 409 `MANAGED_BY_STORE`.

**Pruebas añadidas:** el mismo conjunto de pruebas de §2.6 corre contra ambos adaptadores del puerto (fake de Apple/Google para `inprocess`, HTTP simulado del gateway para `gateway`); el aplicador se prueba solo con `PaymentEvent`, sin saber del proveedor.

### 2.6 Tests (obligatorios)
Servicios con clientes de tienda falsos: verify feliz/duplicado/otra cuenta/producto desconocido; cada fila de la tabla 2.3; idempotencia de evento repetido; evento desordenado; cron no toca tienda; cancel/reactivate → 409; cruce Wompi↔tienda → 409; webhook con firma inválida → 400/401. E2E API en `e2e/api/` según Playwright gate.

## 3. lila_client — cambios

### 3.1 Abstracción multiplataforma
`commonMain`: interfaz `StoreBilling` (`loadProducts(ids)`, `purchase(productId, accountToken)`, `restore()`, `observeUpdates()`) con resultados tipados `PurchaseResult { Success(proof) | Cancelled | Pending | Failed(reason) }`. Registrar en `di/common.module.kt`.

- **Android** (`androidMain`): Play Billing Library (KTX, v7+). `obfuscatedAccountId` = hash del userId. Enviar `purchaseToken` a `/store/google/verify`; **no** consumir/ack localmente (lo hace el backend). Manejar `PENDING` y compras no reconocidas al arrancar (`queryPurchasesAsync`).
- **iOS** (`iosMain` + `iosApp`): StoreKit 2 es Swift-only → puente Swift expuesto a Kotlin igual que `notifications.bridge.ios.kt`. `Product.purchase(options: [.appAccountToken(uuid)])`, escuchar `Transaction.updates`, `AppStore.sync()` para restaurar; enviar `jwsRepresentation` a `/store/apple/verify` y solo entonces `transaction.finish()`.

### 3.2 Repositorio / UI
- `SubscriptionApiClient`: dos métodos de verify; `SubscriptionRepository` emite `DataChange` **solo tras** respuesta 2xx (regla de CLAUDE.md).
- Paywall "Elige tu plan" (`plan.choose`): precio y periodo tomados de `Product` de la tienda (no de `amountInCents`); texto legal obligatorio (Apple 3.1.2): precio, periodicidad, renovación automática, cómo cancelar, enlaces a Términos y Política de privacidad; botón **"Restaurar compras"** visible.
- Quitar del flujo mobile: campo de código de descuento, `checkout.*` y WebView de Wompi.
- "Mi plan": si `billingProvider` es `apple`/`google`, "Gestionar suscripción" abre Ajustes de la tienda (`apps.apple.com/account/subscriptions` / Play subscriptions deep link) en lugar de cancelar/reactivar vía API. Si es `wompi`, se mantiene el comportamiento actual.
- Eliminar cuenta: aviso "tu suscripción de la tienda no se cancela sola; gestiónala en Ajustes".
- Strings solo en `utils/wording/`; estados loading/pending/error según Figma (los no diseñados → pregunta abierta).
- Capabilities/proyecto: iOS agregar capability **In-App Purchase**; archivo `.storekit` de configuración para pruebas locales.

### 3.3 Tests y verificación
`commonTest`: lógica de estados de compra con `StoreBilling` falso, repositorio (verify OK/409/422), paywall logic. `testDebugUnitTest` + `assembleDebug` + prueba en Sandbox (TestFlight) y Play (testers de licencia) con checklist: comprar, cancelar, expirar, restaurar, reinstalar, segundo dispositivo, compra pendiente.

## 4. Orden de ejecución
1. Prerrequisitos manuales (§1) + decisiones D1–D5.
2. `be-agent`: ms-lila §2 con la costura de §2.7 en modo `inprocess` (rama `feature/store-billing`, desplegar a **staging** con sandbox/test). No espera al gateway.
2b. Más adelante (fase 2c del contrato del gateway): activar el modo `gateway` y migrar vínculos.
3. `mobile-agent`: Android §3 → iOS §3 (necesita BE en staging).
4. QA en sandbox de ambas tiendas → build `beta_prod` → envío a revisión con la cuenta demo y notas explicando cómo probar la compra.

## 5. Riesgos
- Apple exige que **el primer IAP se envíe junto con una versión de la app** para su revisión.
- Si el precio IAP ≠ Wompi, la web y mobile tendrán precios distintos (permitido, pero comunicarlo).
- Webhooks perdidos → mitigado por el job de reconciliación (§2.4).
- Sin las llaves de IAP/Play cargadas en SSM de `prod`, el verify falla en producción: añadir chequeo al deploy.
