import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/admin-auth";
import { MeliClient } from "../../../lib/meli";

// POST /api/cron/ml-price-sync — empuja precio y stock a los ítems de ML ya
// publicados que quedaron marcados en la cola (products.ml_sync_dirty=1).
//
// El trigger trg_products_ml_dirty (migración 026) marca dirty cuando cambian
// price o available_qty (recálculo por dólar de sync-elit, ventas, ediciones
// admin). Este endpoint drena la cola en lotes chicos para respetar el límite
// free de 50 subrequests por invocación y no golpear el rate-limit de ML.
//
// Auth: Bearer DIGEST_TOKEN (cron del worker) o sesión admin.
// Query: ?limit=1..40 (default 30).

interface PriceSyncEnv {
  DB: D1Database;
  DIGEST_TOKEN?: string;
  ML_CLIENT_ID?: string;
  ML_CLIENT_SECRET?: string;
}

interface PendingRow {
  id: string;
  title: string;
  ml_item_id: string;
  price: number;
  available_qty: number;
  ml_sync_dirty_at: string | null;
}

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 40;
// Reintento de errores (p.ej. ítem under_review / 340): no reintentar cada 15
// minutos; la marca dirty queda pendiente y se reintenta a las 6 horas.
const ERROR_COOLDOWN_HOURS = 6;

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const POST: APIRoute = async ({ locals, request }) => {
  const env = (locals.runtime as any).env as PriceSyncEnv;

  if (!env.DIGEST_TOKEN) {
    return json(500, { ok: false, error: "DIGEST_TOKEN no configurado (Pages secret)" });
  }
  const auth = request.headers.get("Authorization") || "";
  const isAdminSession = auth !== `Bearer ${env.DIGEST_TOKEN}` ? await requireAdmin(locals, request) : null;
  if (auth !== `Bearer ${env.DIGEST_TOKEN}` && !isAdminSession) {
    return json(401, { ok: false, error: "No autorizado" });
  }

  try {
    const url = new URL(request.url);
    const limit = Math.min(
      MAX_LIMIT,
      Math.max(1, Number(url.searchParams.get("limit") ?? DEFAULT_LIMIT) || DEFAULT_LIMIT),
    );

    const { results } = await env.DB.prepare(
      `SELECT id, title, ml_item_id, price, available_qty, ml_sync_dirty_at
         FROM products
        WHERE ml_sync_dirty = 1
          AND ml_item_id IS NOT NULL AND ml_item_id <> ''
          AND status <> 'archived'
          AND price > 0
          AND (ml_last_error_at IS NULL OR ml_last_error_at < datetime('now', ?))
        ORDER BY ml_sync_dirty_at ASC, rowid ASC
        LIMIT ?`,
    )
      .bind(`-${ERROR_COOLDOWN_HOURS} hours`, limit)
      .all<PendingRow>();

    const pending = (results ?? []) as unknown as PendingRow[];
    const client = new MeliClient(env.DB, env.ML_CLIENT_ID ?? "", env.ML_CLIENT_SECRET ?? "");

    let updated = 0;
    let failed = 0;
    const writes: D1PreparedStatement[] = [];

    for (const row of pending) {
      const newPrice = Number(row.price);
      const newQty = Math.max(0, Math.floor(Number(row.available_qty ?? 0)));
      try {
        await client.request(`/items/${row.ml_item_id}`, "PUT", {
          price: newPrice,
          available_quantity: newQty,
        });
        updated++;
        // Guard por si el producto volvió a cambiar mientras el PUT estaba en
        // vuelo: solo limpiamos si ml_sync_dirty_at sigue siendo el mismo.
        writes.push(
          env.DB.prepare(
            `UPDATE products
                SET ml_sync_dirty = 0,
                    ml_sync_dirty_at = NULL,
                    ml_last_error_at = NULL
              WHERE id = ? AND ml_sync_dirty_at IS ?`,
          ).bind(row.id, row.ml_sync_dirty_at),
        );
        writes.push(
          env.DB.prepare(
            `INSERT INTO meli_events (event_type, entity, entity_id, status, message, payload)
             VALUES ('meli_sync', 'product', ?, 'updated', ?, ?)`,
          ).bind(
            row.id,
            `Precio/stock actualizados ${row.ml_item_id}`,
            JSON.stringify({ ml_item_id: row.ml_item_id, price: newPrice, available_quantity: newQty }),
          ),
        );
      } catch (e) {
        failed++;
        const msg = e instanceof Error ? e.message : String(e);
        writes.push(
          env.DB.prepare(
            `UPDATE products SET ml_last_error_at = datetime('now') WHERE id = ?`,
          ).bind(row.id),
        );
        writes.push(
          env.DB.prepare(
            `INSERT INTO meli_events (event_type, entity, entity_id, status, message, payload)
             VALUES ('meli_sync', 'product', ?, 'error', ?, ?)`,
          ).bind(
            row.id,
            msg.slice(0, 500),
            JSON.stringify({ ml_item_id: row.ml_item_id, title: row.title, price: newPrice, available_quantity: newQty }),
          ),
        );
      }
    }

    writes.push(
      env.DB.prepare("UPDATE meli_tokens SET last_sync_at = datetime('now') WHERE id = 1"),
    );

    if (writes.length) {
      try {
        await env.DB.batch(writes);
      } catch (e) {
        console.error("[ml-price-sync] batch de escritura falló:", e);
      }
    }

    return json(200, {
      ok: true,
      limit,
      considered: pending.length,
      updated,
      failed,
    });
  } catch (e) {
    return json(500, { ok: false, error: e instanceof Error ? e.message : String(e) });
  }
};
