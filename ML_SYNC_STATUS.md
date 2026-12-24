# Estado de la integración Mercado Libre — Lanús Computación

**Actualizado:** 2026-12-24 (UTC) · **Estado:** CONECTADO y sincronizando (backlog en curso)

---

## 1. Resumen ejecutivo

| Pieza | Estado | Detalle |
|---|---|---|
| OAuth + PKCE | ✅ | Token SEES424202 vigente con auto-refresh (`MeliClient` single-flight) |
| Mapper de items | ✅ v2 | Contrato ML dic-2026: `family_name` obligatorio, `title` PROHIBIDO, atributos `BRAND`/`MODEL`/`EAN` |
| Sync incremental | ✅ | `/api/cron/ml-sync?limit=N` procesa solo productos SIN `ml_item_id` (cursor persistente) |
| Writes D1 | ✅ batch | 1 subrequest por producto (límite free: 50 subrequests/invocación) |
| Cron | ⚠️ | Worker `lanus-digest-trigger`: `*/30` desplegado; cambio a `*/15` PENDIENTE de deploy |
| Webhook ML | ✅ | `/api/webhook/ml-sales` recibe notificaciones (topics `items`, `user_products` → ignoradas, logueadas) |
| Guards | ✅ | `missing_category`, `invalid_price`, `invalid_title` → `skipped` con evento |
| Fallback listing | ✅ | Error 173/`listing_type` → reintento con `gold_pro` |

## 2. Hallazgos críticos del contrato ML (dic 2026)

1. **PKCE obligatorio**: el intercambio de token exige `code_verifier`; sin él → `400 invalid_request: code_verifier is a required parameter`. Implementado en `api/meli/connect.ts` (cookie HttpOnly `meli_oauth_verifier`) + `api/auth/ml-callback.ts`.
2. **`family_name` obligatorio y `title` prohibido** cuando `family_name` está presente: enviar `title` → `400 body.invalid_fields [title]`. ML genera el título desde `family_name` + atributos.
3. **Atributos de catálogo obligatorios** por categoría (p.ej. `BRAND`, `MODEL` en Computación/Almacenamiento): `cause_id 3704/7711` si faltan. El mapper los deriva: BRAND ← `products.brand`, MODEL ← título sin marca, EAN ← `products.ean`.
4. **`listing_type_id: gold_special`** rechazado en algunas categorías (`cause_id 173`) → fallback `gold_pro`.
5. **Límite de 50 subrequests por invocación** (plan free): cada `fetch` a ML y cada query D1 cuentan. Por eso `syncAllProducts` acumula `UPDATE products` + `INSERT meli_events` y los escribe en un solo `db.batch()` al final.

## 3. Flujo OAuth (recuperación tras token inválido)

1. Admin → `/admin/integraciones/ml` → "Conectar cuenta Mercado Libre" (`GET /api/meli/connect`).
2. Login ML + pantalla "Autorizar" (la app no está certificada; funciona igual).
3. Callback valida `state` (cookie) e intercambia el code con `code_verifier` (PKCE).
4. Guarda en `meli_tokens` (id=1) y redirige `?status=success|error`.
5. Diagnóstico de fallos: cada fallo del callback escribe un evento `meli_sync` con `entity_id='oauth_callback'` y el motivo HTTP completo.

## 4. Sync incremental — mecánica

- Endpoint `POST /api/cron/ml-sync` (Bearer `DIGEST_TOKEN` o sesión admin).
- Query: `SELECT * FROM products WHERE status<>'archived' AND (ml_item_id IS NULL OR ml_item_id='') AND price>0 LIMIT ?` (default 45, máx 500).
- Filtra en código los que no resuelven categoría MLA (`resolveMeliCategoryId`).
- Por producto: 1 fetch a ML (POST create o PUT update). Al final: 1 `db.batch()` con UPDATEs + eventos.
- Si la invocación muere a mitad (límite ML/timeout), el progreso queda guardado y la siguiente corrida continúa (cursor natural por `ml_item_id`).
- Worker `lanus-digest-trigger` dispara el endpoint cada 30 min (y 12:00/20:00 UTC para el digest de email). **Pendiente**: subir a `*/15` (código ya commiteado en `workers/digest-trigger`, falta `wrangler deploy` — requiere auth de Cloudflare).

## 5. Pendientes

| # | Tarea | Bloqueador |
|---|---|---|
| 1 | Deploy worker `digest-trigger` con cron `*/15` | Auth Cloudflare (device flow) |
| 2 | API token estable para Wrangler (fin de la rotación OAuth) | Idem (crear vía `cf accounts tokens create`) |
| 3 | Iterar atributos faltantes por categoría (errores 3704/7711 en `meli_events`) | Revisar eventos cuando el backlog baje |
| 4 | Modo "update" periódico de precio/stock para ya publicados (hoy solo botón admin full-sync) | Diseño |
| 5 | Cuando el backlog vacíe: bajar cron a diario | — |

## 6. Notas operativas

- **Wrangler en Windows** crashea con `Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)` en algunos deploys; verificar siempre por API (`/pages/projects/lanuscomputacion/deployments`) si el deploy llegó.
- **CI**: el proyecto Pages tiene integración Git con GitHub (push a `main` = build + deploy automático, ~2 min). No existe push-to-deploy vía GitHub Actions (solo `D1 quota watch` agendado).
- **`.wrangler/deploy/config.json` fantasma** en la raíz del worktree provoca errores de configuración ambigua en wrangler; borrar `happy-forest/.wrangler` antes de deployar workers desde subcarpetas.
- **Auth de Cloudflare inestable**: los tokens OAuth de `cf` CLI rotan y dejan tokens muertos en `default.json`; el device flow (`cf auth login --force`) es el camino de recuperación (aprobar en ≤5 min).
- Cuota D1: cada corrida lee ≤45 filas + writes acotados; impacto despreciable vs 5M/día del free tier.

## 7. Comandos útiles

```bash
# Ver deployments de Pages (requiere token)
curl -H "Authorization: Bearer $TOKEN" \
  "https://api.cloudflare.com/client/v4/accounts/793d012a405417ee4382f1ef1869753e/pages/projects/lanuscomputacion/deployments?per_page=5"

# Backlog y publicados (D1)
cf d1 query c0a53831-2932-4dc5-94d9-b37be72e8219 --sql \
  "SELECT COUNT(*) AS publicados FROM products WHERE ml_item_id IS NOT NULL AND ml_item_id <> ''"

# Errores recientes del sync
cf d1 query c0a53831-2932-4dc5-94d9-b37be72e8219 --sql \
  "SELECT substr(message,1,120) m, COUNT(*) n FROM meli_events WHERE status='error' AND event_type='meli_sync' AND created_at > datetime('now','-1 hour') GROUP BY m ORDER BY n DESC LIMIT 10"
```