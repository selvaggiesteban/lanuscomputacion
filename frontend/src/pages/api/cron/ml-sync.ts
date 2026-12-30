import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/admin-auth";
import { MeliClient } from "../../../lib/meli";
import { MeliSyncService } from "../../../lib/meli-sync-service";
import { type Product } from "../../../lib/d1";

// POST /api/cron/ml-sync — sincronización total de productos con Mercado Libre
// para el cron externo (cron-job.org). Equivalente al worker workers/ml-sync
// (no desplegado): corre desde este endpoint de Pages protegido con el secret
// DIGEST_TOKEN, igual que /api/digest.
// Auth: Authorization: Bearer <DIGEST_TOKEN>.
// `null` como categoría = resolución interna de categoría por producto
// (contrato con lib/meli-sync-service.ts).

interface CronEnv {
  DB: D1Database;
  DIGEST_TOKEN?: string;
  ML_CLIENT_ID?: string;
  ML_CLIENT_SECRET?: string;
}

export const POST: APIRoute = async ({ locals, request }) => {
  const env = (locals.runtime as any).env as CronEnv;

  if (!env.DIGEST_TOKEN) {
    return new Response(JSON.stringify({ ok: false, error: "DIGEST_TOKEN no configurado (Pages secret)" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
  const auth = request.headers.get("Authorization") || "";
  const isAdminSession = auth !== `Bearer ${env.DIGEST_TOKEN}` ? await requireAdmin(locals, request) : null;
  if (auth !== `Bearer ${env.DIGEST_TOKEN}` && !isAdminSession) {
    return new Response(JSON.stringify({ ok: false, error: "No autorizado" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    // Sync incremental: solo productos SIN ml_item_id (aquellos ya publicados
    // se actualizan por precio/stock desde el panel admin o un modo dedicado).
    // El límite acota cada corrida para no exceder el wall-time de la función
    // ni el rate-limit de ML; el cursor avanza solo entre corridas.
    const url = new URL(request.url);
    // 20 por corrida: con creaciones pausadas cada ítem nuevo consume 2
    // subrequests (POST + PUT paused); 20×2 + batch + select < 50.
    const limit = Math.min(500, Math.max(1, Number(url.searchParams.get("limit") ?? 20)));

    const { results } = await env.DB.prepare(
      `SELECT * FROM products
       WHERE status <> 'archived'
         AND (ml_item_id IS NULL OR ml_item_id = '')
         AND price > 0
         AND thumbnail IS NOT NULL AND thumbnail <> ''
         AND thumbnail NOT LIKE '%placeholder%'
         AND (ml_last_error_at IS NULL OR ml_last_error_at < datetime('now', '-1 day'))
         AND (ml_publish_skip IS NULL OR ml_publish_skip = '')
       ORDER BY rowid
       LIMIT ?`,
    ).bind(limit).all();

    // La resolución de categoría (y sus skips con cooldown) vive en el servicio;
    // acá sólo se acota el lote.
    const candidates = results as unknown as Product[];

    const client = new MeliClient(env.DB, env.ML_CLIENT_ID ?? "", env.ML_CLIENT_SECRET ?? "");
    const svc = new MeliSyncService(client);
    const result = await svc.syncAllProducts(candidates, null, env.DB);
    return new Response(JSON.stringify({ ok: true, limit, considered: candidates.length, ...result }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
