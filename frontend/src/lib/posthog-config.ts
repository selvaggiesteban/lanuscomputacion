/**
 * Configuración de PostHog (analítica de producto).
 *
 * El project token es PÚBLICO por diseño (se embebe en el cliente), por eso
 * puede vivir en el repo. Mientras `token` esté vacío, toda la instrumentación
 * queda inerte (no se carga snippet, no se capturan eventos server-side).
 *
 * `proxyPath` rutea el tráfico de ingestión por nuestro propio dominio
 * (/ingest → host de PostHog) para recuperar las vistas que los bloqueadores
 * de anuncios descartan al cargar el host de PostHog directamente.
 */
export const POSTHOG_CONFIG = {
  /** Project API Key del proyecto (phc_...). Vacío = analytics desactivado. */
  token: "",
  /** Host de ingestión según región: https://eu.i.posthog.com | https://us.i.posthog.com */
  host: "https://eu.i.posthog.com",
  /** Ruta del proxy anti-adblock en el mismo dominio (null = sin proxy). */
  proxyPath: "/ingest",
};

/** Host efectivo para el cliente (proxy same-origin cuando está configurado). */
export function posthogClientHost(origin: string): string {
  return POSTHOG_CONFIG.proxyPath ? `${origin}${POSTHOG_CONFIG.proxyPath}` : POSTHOG_CONFIG.host;
}