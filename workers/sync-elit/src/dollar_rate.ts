/**
 * Dollar rate provider — official BCRA exchange rate (Estadísticas Cambiarias v1.0).
 *
 * No fallback: if the BCRA API fails we return null and the sync aborts.
 * The next scheduled run retries automatically (wait for the API to recover).
 *
 * Usage:
 *   const rate = await getDollarRate();
 */

const BCRA_URL = "https://api.bcra.gob.ar/estadisticascambiarias/v1.0/Cotizaciones/USD";

export interface DollarRateResult {
  rate: number;
  source: "bcra";
  fetchedAt: string;
}

/**
 * Fetch the official USD/ARS rate from BCRA (Estadísticas Cambiarias v1.0).
 * Returns null on any failure so callers can skip the run without writing
 * a bogus rate or recalculating prices.
 */
async function fetchBcraRate(): Promise<DollarRateResult | null> {
  try {
    const resp = await fetch(BCRA_URL, {
      headers: { Accept: "application/json" },
    });

    if (!resp.ok) {
      console.warn(`[dollar_rate] BCRA HTTP ${resp.status} — sync skipped, retrying next run`);
      return null;
    }

    const data = await resp.json() as {
      results?: Array<{ detalle?: Array<{ tipoCotizacion?: number }> }>
    };
    const cotizacion = data?.results?.[0]?.detalle?.[0]?.tipoCotizacion;

    if (typeof cotizacion === "number" && cotizacion > 0) {
      return { rate: cotizacion, source: "bcra", fetchedAt: new Date().toISOString() };
    }

    console.warn("[dollar_rate] BCRA returned no valid rate — sync skipped, retrying next run");
    return null;
  } catch (err) {
    console.error("[dollar_rate] BCRA fetch error — sync skipped, retrying next run:", err);
    return null;
  }
}

/**
 * Get the official dollar rate from BCRA, or null if unavailable.
 */
export async function getDollarRate(): Promise<DollarRateResult | null> {
  return fetchBcraRate();
}

/**
 * Save dollar rate to history table.
 */
export async function saveDollarRateHistory(db: D1Database, rate: number, source: string): Promise<void> {
  await db.prepare(
    "INSERT INTO dollar_rate_history (rate, source, fetched_at) VALUES (?, ?, ?)"
  ).bind(rate, source, new Date().toISOString()).run();
}

/**
 * Get the previous dollar rate (the one before the current fetch).
 */
export async function getPreviousDollarRate(db: D1Database): Promise<number | null> {
  const row = await db.prepare(
    "SELECT rate FROM dollar_rate_history ORDER BY fetched_at DESC LIMIT 1"
  ).first<{ rate: number }>();
  return row?.rate ?? null;
}

/**
 * Calculate percentage change between two rates.
 */
export function dollarRateChange(oldRate: number, newRate: number): number {
  if (oldRate === 0) return 0;
  return ((newRate - oldRate) / oldRate) * 100;
}
