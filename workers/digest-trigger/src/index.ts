// Cron trigger: llama al endpoint POST /api/digest del sitio (Pages) con
// Bearer DIGEST_TOKEN. Un reintento tras 15s si el primer intento falla.
// Cron 02:00 UTC: mismo token para POST /api/cron/ml-sync (sync ML diario).
export interface Env {
  DIGEST_TOKEN: string;
  TARGET_URL?: string;
}

const DEFAULT_TARGET = "https://lanuscomputacion.com/api/digest";
const ML_SYNC_TARGET = "https://lanuscomputacion.com/api/cron/ml-sync";
const ML_SYNC_CRON = "*/15 * * * *";
const ML_PRICE_TARGET = "https://lanuscomputacion.com/api/cron/ml-price-sync";
const ML_PAUSE_TARGET = "https://lanuscomputacion.com/api/cron/ml-pause-sweep";

async function fire(env: Env, url: string, label: string): Promise<void> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.DIGEST_TOKEN}`,
    },
    body: JSON.stringify({}),
  });
  const body = await res.text();
  console.log(`[${label}] HTTP ${res.status}: ${body.slice(0, 2000)}`);
  if (!res.ok) throw new Error(`${label} endpoint HTTP ${res.status}`);
}

export default {
  async scheduled(event: ScheduledController, env: Env, ctx: WaitUntil): Promise<void> {
    const isMlSync = event.cron === ML_SYNC_CRON;
    const url = isMlSync ? ML_SYNC_TARGET : env.TARGET_URL || DEFAULT_TARGET;
    const label = isMlSync ? "ml-sync" : "digest";
    ctx.waitUntil(
      (async () => {
        try {
          await fire(env, url, label);
        } catch (e) {
          console.error(`[${label}] intento 1 falló: ${(e as Error).message}`);
          await new Promise((r) => setTimeout(r, 15000));
          await fire(env, url, label);
        }
        // Precio/stock de ítems YA publicados (cola ml_sync_dirty del trigger
        // de la migración 026). Invocación separada = presupuesto propio de
        // subrequests (hasta 30 PUTs a ML por corrida).
        if (isMlSync) {
          try {
            await fire(env, ML_PRICE_TARGET, "ml-price-sync");
          } catch (e) {
            console.error(`[ml-price-sync] fallo: ${(e as Error).message}`);
          }
        }
        // Barrido de seguridad de la pausa: corre después del sync para que el
        // cursor avance en cada tick (cursor en app_config.ml_pause_cursor).
        if (isMlSync) {
          try {
            await fire(env, ML_PAUSE_TARGET, "ml-pause-sweep");
          } catch (e) {
            console.error(`[ml-pause-sweep] fallo: ${(e as Error).message}`);
          }
        }
      })()
    );
  },
};
