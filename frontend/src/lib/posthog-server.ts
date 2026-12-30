import { POSTHOG_CONFIG } from "./posthog-config";

/**
 * Captura server-side en PostHog (órdenes ML/MP, B2B aprobado, etc.).
 * Usa el endpoint /batch/ del host de ingestión; nunca lanza: la analítica
 * jamás debe romper un flujo de venta.
 */
export async function captureServer(
  distinctId: string,
  event: string,
  properties: Record<string, unknown> = {},
): Promise<void> {
  const { token, host } = POSTHOG_CONFIG;
  if (!token) return;
  try {
    await fetch(`${host}/batch/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: token,
        batch: [
          {
            event,
            distinct_id: distinctId,
            properties: { ...properties, source: "server" },
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });
  } catch (e) {
    console.error("[posthog] server capture falló:", e instanceof Error ? e.message : e);
  }
}