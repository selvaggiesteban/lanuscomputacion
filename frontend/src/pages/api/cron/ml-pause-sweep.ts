import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/admin-auth";
import { MeliClient } from "../../../lib/meli";

// POST /api/cron/ml-pause-sweep — barrido de seguridad de la pausa ML.
// Red de aterrizaje del webhook auto-pausa: recorre los ítems publicados con
// cursor (app_config.ml_pause_cursor) y los deja en status=paused si están
// activos. Los under_review se saltean (ML no permite cambiar su status,
// cause 340) y se reintroducen en el próximo ciclo del cursor.
// Auth: Bearer DIGEST_TOKEN (cron del worker) o sesión admin.
// Presupuesto: 40 GET por corrida + PUTs solo de activos (< 50 subrequests).

const BATCH = 40;

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const POST: APIRoute = async ({ locals, request }) => {
  const env = locals.runtime.env as {
    DB: D1Database;
    ML_CLIENT_ID?: string;
    ML_CLIENT_SECRET?: string;
    DIGEST_TOKEN?: string;
  };

  const auth = request.headers.get("Authorization") || "";
  const isAdminSession = auth !== `Bearer ${env.DIGEST_TOKEN}` ? await requireAdmin(locals, request) : null;
  if (auth !== `Bearer ${env.DIGEST_TOKEN}` && !isAdminSession) {
    return json(401, { ok: false, error: "No autorizado" });
  }

  // Solo barrer cuando la config pide publicaciones pausadas.
  const cfg = await env.DB.prepare("SELECT value FROM app_config WHERE key = 'ml_create_status'").first<{ value: string }>();
  if (cfg?.value !== "paused") {
    return json(200, { ok: true, skipped: "ml_create_status != paused" });
  }

  const cur = await env.DB.prepare("SELECT value FROM app_config WHERE key = 'ml_pause_cursor'").first<{ value: string }>();
  let cursor = parseInt(cur?.value || "0", 10) || 0;

  const { results } = await env.DB.prepare(
    `SELECT rowid AS rid, id, ml_item_id FROM products
     WHERE ml_item_id IS NOT NULL AND ml_item_id <> '' AND rowid > ?
     ORDER BY rowid LIMIT ?`,
  ).bind(cursor, BATCH).all<{ rid: number; id: string; ml_item_id: string }>();

  const client = new MeliClient(env.DB, env.ML_CLIENT_ID ?? "", env.ML_CLIENT_SECRET ?? "");
  let checked = 0;
  let paused = 0;
  let underReview = 0;
  let next = cursor;

  for (const row of results as unknown as { rid: number; id: string; ml_item_id: string }[]) {
    next = Math.max(next, row.rid);
    checked++;
    try {
      const item = await client.request<{ status?: string }>(`/items/${row.ml_item_id}`);
      if (!item.status || item.status === "paused") continue;
      if (item.status === "under_review") {
        underReview++;
        continue; // cause 340: el status no es modificable todavía
      }
      await client.request(`/items/${row.ml_item_id}`, 'PUT', { status: "paused" });
      paused++;
    } catch {
      // 340 / transitorio: el cursor lo volverá a revisar en el próximo ciclo
    }
  }

  // Cursor circular: al final del catálogo se reinicia.
  if ((results as unknown[]).length < BATCH) next = 0;

  await env.DB.prepare(
    `INSERT INTO app_config (key, value, updated_at) VALUES ('ml_pause_cursor', ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  ).bind(String(next)).run();

  return json(200, { ok: true, checked, paused, underReview, nextCursor: next });
};