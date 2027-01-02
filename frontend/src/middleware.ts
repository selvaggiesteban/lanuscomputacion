import { defineMiddleware } from 'astro:middleware';
import { verifyToken, getJwtSecret } from './lib/auth';
import {
  LEGACY_CATEGORY_REDIRECTS,
  LEGACY_SERVICE_REDIRECTS,
  LEGACY_STATIC_REDIRECTS,
} from './lib/legacy-redirects';
import { LEGACY_PRODUCT_REDIRECTS } from './lib/legacy-product-redirects';

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

// ── Redirects 301 SEO (dominio, barra final, slugs legacy, query malformada) ─
// Corre antes de la caché y del render para que ninguna variante vieja se
// cachee ni llegue a D1. Todo se resuelve en un solo salto cuando se combinan
// www + barra final + slug legacy.
async function canonicalRedirect(request: Request, env: any): Promise<Response | null> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;

  const original = new URL(request.url);
  const url = new URL(original);
  let changed = false;

  if (url.hostname === 'www.lanuscomputacion.com') {
    url.hostname = 'lanuscomputacion.com';
    changed = true;
  }

  // Barra final: todas las URLs canónicas del sitio van sin barra final.
  if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
    url.pathname = url.pathname.replace(/\/+$/, '') || '/';
    changed = true;
  }

  // Query malformada histórica: /categoria/imagen?brand=WD?page%3D3
  // (el valor del parámetro contiene otro "?"). Se limpia y se resuelve el slug.
  if (url.pathname.startsWith('/categoria/')) {
    const malformed = Array.from(url.searchParams.values()).some((v) => v.includes('?'));
    if (malformed) {
      url.search = '';
      changed = true;
    }
    // Paginación inválida o page=1 → 301 a la URL limpia (antes se resolvía
    // dentro de la página; acá evitamos incluso entrar al render/caché).
    const rawPage = url.searchParams.get('page');
    if (rawPage !== null && (!/^\d+$/.test(rawPage) || Number(rawPage) < 1 || Number(rawPage) === 1)) {
      url.searchParams.delete('page');
      changed = true;
    }
  }

  const path = url.pathname;

  if (LEGACY_STATIC_REDIRECTS[path]) {
    url.pathname = LEGACY_STATIC_REDIRECTS[path];
    url.search = '';
    changed = true;
  } else if (path.startsWith('/categoria/')) {
    const rest = path.slice('/categoria/'.length);
    if (rest && !rest.includes('/')) {
      const target = LEGACY_CATEGORY_REDIRECTS[safeDecode(rest).toLowerCase()] || LEGACY_CATEGORY_REDIRECTS[rest];
      if (target) {
        url.pathname = `/categoria/${target}`;
        url.search = '';
        changed = true;
      }
    }
  } else if (path.startsWith('/servicios/')) {
    const rest = path.slice('/servicios/'.length);
    if (rest && !rest.includes('/')) {
      const target = LEGACY_SERVICE_REDIRECTS[safeDecode(rest).toLowerCase()] || LEGACY_SERVICE_REDIRECTS[rest];
      if (target) {
        url.pathname = `/servicios/${target}`;
        changed = true;
      }
    }
  } else if (path.startsWith('/productos/')) {
    const oldSlug = safeDecode(path.slice('/productos/'.length));
    if (oldSlug && !oldSlug.includes('/')) {
      let target = LEGACY_PRODUCT_REDIRECTS[oldSlug];
      if (!target) {
        // /productos/<slug> era la ruta vieja. Para slugs que ya existen con el
        // mismo nombre se valida contra D1 (solo se consulta por rutas legacy
        // 404, no por el catálogo normal).
        try {
          const row = await env?.DB?.prepare('SELECT slug FROM products WHERE slug = ? LIMIT 1')
            .bind(oldSlug)
            .first<{ slug: string }>();
          if (row?.slug) target = row.slug;
        } catch {
          // sin DB → sigue el flujo normal (404)
        }
      }
      if (target) {
        url.pathname = `/producto/${target}`;
        url.search = '';
        changed = true;
      }
    }
  } else if (path.startsWith('/producto/')) {
    const oldSlug = safeDecode(path.slice('/producto/'.length));
    if (oldSlug && !oldSlug.includes('/')) {
      const target = LEGACY_PRODUCT_REDIRECTS[oldSlug];
      if (target) {
        url.pathname = `/producto/${target}`;
        url.search = '';
        changed = true;
      }
    }
  }

  if (changed && url.href !== original.href) {
    return Response.redirect(url.toString(), 301);
  }
  return null;
}

// ── Edge cache for public catalog pages (D1 quota protection) ──────────────
// Rendered HTML is stored at the Cloudflare edge via the Cache API so repeat
// visits and crawlers never execute D1 queries (free tier: 5M rows_read/day).
// Never cached: /admin*, /api*, account/cart/checkout pages, non-200
// responses and Set-Cookie responses.
// Los TTL están alineados con el sync horario de Mercado Libre: con15-60 min
// de frescura como máximo y un corte de consumo de D1 de ~90% por visita
// repetida. Cada render frío escanea products completa; con5 min de TTL y
// tráfico de crawlers la cuota free tier se agotaba en horas.
const CACHE_RULES: { test: RegExp; sMaxAge: number }[] = [
  { test: /^\/$/, sMaxAge: 900 }, // home
  { test: /^\/ofertas$/, sMaxAge: 900 },
  { test: /^\/categoria\/[^/]+$/, sMaxAge: 3600 },
  { test: /^\/producto\/[^/]+$/, sMaxAge: 3600 },
  { test: /^\/busqueda\/[^/]+$/, sMaxAge: 600 },
  { test: /^\/api\/search$/, sMaxAge: 300 }, // autocomplete/search API - 5 min
  { test: /^\/api\/config$/, sMaxAge: 300 }, // config pública (shipping_cost)
  { test: /^\/sitemap\.xml$/, sMaxAge: 3600 },
  { test: /^\/servicios(\/[^/]+)?$/, sMaxAge: 3600 },
  {
    test: /^\/(como-comprar|contacto|preguntas-frecuentes|politicas-de-privacidad|politicas-de-cookies|politicas-de-envios-y-devoluciones|politica-de-devoluciones|b2b)$/,
    sMaxAge: 3600,
  },
];

// Long-lived backup copy: served only when the origin render fails (e.g. D1
// quota exhausted), so visitors still see the last good version of the page.
const STALE_TTL = 604800; // 7 days

// Bump this to invalidate every edge cache entry at once (deploy-time cache bust).
const CACHE_VERSION = 'v9-20270102';
// Copias stale de versiones anteriores: si D1 no responde (p. ej. límite diario
// free tier agotado) se sirve la última copia buena conocida en vez de un 503.
const FALLBACK_CACHE_VERSIONS = [
  'v8-20270102',
  'v7-20261231',
  'v6-20261231',
  'v5-20261231',
  'v4-20261224',
  'v3-20261216',
  'v2-20261216',
];

function matchCacheRule(pathname: string) {
  // Match against path only (without query string) so /categoria/todas?page=2
  // uses the same cache rule as /categoria/todas
  const pathOnly = pathname.split('?')[0];
  for (const rule of CACHE_RULES) {
    if (rule.test.test(pathOnly)) return rule;
  }
  return null;
}

// Cache key: conserva solo los parámetros que realmente cambian el HTML,
// normalizados (page/min/max numéricos, sort válido, brand). Los parámetros
// de tracking o aleatorios (utm_*, fbclid, ?x=1) NO crean una entrada nueva:
// antes cada variante de query forzaba un render frío contra D1.
// Reglas por ruta:
//  - /categoria/[slug]: brand, min_price, max_price, sort, page
//  - /busqueda/[q]: page
//  - /api/search: q, category, brand, page, limit
//  - producto, home, ofertas, servicios, sitemap, estáticas: sin query
const CATEGORY_FILTER_PARAMS = new Set(['brand', 'min_price', 'max_price', 'page', 'sort']);
const VALID_SORT_VALUES = new Set(['price_asc', 'price_desc', 'newest']);
const SEARCH_API_PARAMS = new Set(['q', 'category', 'brand', 'page', 'limit']);

function normalizedCacheUrl(url: URL, version = CACHE_VERSION): URL {
  const normalizedUrl = new URL(url);
  normalizedUrl.search = '';
  const pathname = normalizedUrl.pathname;
  const params: [string, string][] = [];

  if (/^\/categoria\/[^/]+$/.test(pathname)) {
    for (const key of ['brand', 'min_price', 'max_price', 'page', 'sort']) {
      if (!CATEGORY_FILTER_PARAMS.has(key)) continue;
      const raw = url.searchParams.get(key);
      if (raw === null) continue;
      const value = raw.trim();
      if (!value) continue;
      if (key === 'page') {
        const num = Number(value);
        if (Number.isFinite(num) && num > 1) params.push([key, String(Math.trunc(num))]);
      } else if (key === 'min_price' || key === 'max_price') {
        const num = Number(value);
        if (Number.isFinite(num) && num > 0) params.push([key, String(num)]);
      } else if (key === 'sort') {
        if (VALID_SORT_VALUES.has(value)) params.push([key, value]);
      } else {
        params.push([key, value]);
      }
    }
  } else if (/^\/busqueda\/[^/]+$/.test(pathname)) {
    const raw = url.searchParams.get('page');
    const num = raw ? Number(raw.trim()) : NaN;
    if (Number.isFinite(num) && num > 0) params.push(['page', String(Math.trunc(num))]);
  } else if (pathname === '/api/search') {
    for (const key of ['q', 'category', 'brand', 'page', 'limit']) {
      if (!SEARCH_API_PARAMS.has(key)) continue;
      const raw = url.searchParams.get(key);
      if (raw === null) continue;
      const value = raw.trim();
      if (!value) continue;
      if (key === 'page' || key === 'limit') {
        const num = Number(value);
        if (Number.isFinite(num) && num > 0) params.push([key, String(Math.trunc(num))]);
      } else if (key === 'q') {
        params.push([key, value.replace(/\s+/g, ' ')]);
      } else {
        params.push([key, value]);
      }
    }
  }

  params.sort(([a], [b]) => a.localeCompare(b));
  // Conserva parámetros repetidos? Solo se toma el primero de cada clave
  // (searchParams.get) para acotar variantes.
  for (const [key, value] of params) normalizedUrl.searchParams.append(key, value);
  normalizedUrl.searchParams.set('cv', version);
  return normalizedUrl;
}

function cacheKeyUrl(url: URL, version = CACHE_VERSION): URL {
  return normalizedCacheUrl(url, version);
}

function cacheKeyFor(url: URL): Request {
  return new Request(cacheKeyUrl(url));
}

function staleKeyFor(url: URL, version = CACHE_VERSION): Request {
  const normalizedUrl = cacheKeyUrl(url, version);
  return new Request(new URL(`/__stale${normalizedUrl.pathname}${normalizedUrl.search}`, normalizedUrl));
}

async function matchStale(cache: Cache, url: URL): Promise<Response | null> {
  for (const version of [CACHE_VERSION, ...FALLBACK_CACHE_VERSIONS]) {
    try {
      const stale = await cache.match(staleKeyFor(url, version));
      if (stale) {
        const headers = new Headers(stale.headers);
        headers.set('X-Cache', 'STALE');
        headers.set('X-Cache-Version', version);
        headers.set('Cache-Control', 'no-store');
        return new Response(stale.body, { status: 200, headers });
      }
    } catch {
      // Esta versión no tiene copia stale → probar la siguiente
    }
  }
  return null;
}

function unavailableResponse(pathname: string, retryAfter = '300'): Response {
  if (pathname.startsWith('/api/')) {
    return new Response(
      JSON.stringify({
        error: 'Servicio temporalmente no disponible. Intentá de nuevo en unos minutos.',
      }),
      {
        status: 503,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Retry-After': retryAfter,
        },
      }
    );
  }

  const html = `<!DOCTYPE html>
<html lang="es-AR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="30">
<title>Lanus Computación — Sitio no disponible</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
       background:#0f172a;color:#e2e8f0;font-family:system-ui,-apple-system,sans-serif}
  .card{max-width:26rem;padding:2rem;text-align:center}
  h1{font-size:1.25rem;margin:0 0 .75rem}
  p{color:#94a3b8;line-height:1.6;margin:0 0 1.25rem}
  .dot{display:inline-block;width:.5rem;height:.5rem;border-radius:50%;background:#f59e0b;
       margin-right:.5rem;animation:p 1.2s infinite}
  @keyframes p{50%{opacity:.3}}
  small{color:#64748b}
</style>
</head>
<body>
<main class="card">
  <h1><span class="dot"></span>Estamos teniendo un problema temporal</h1>
  <p>El sitio se está restaurando. Esta página se actualizará automáticamente en unos segundos.</p>
  <small>Si persiste, escribinos a info@lanuscomputacion.com</small>
</main>
</body>
</html>`;

  return new Response(html, {
    status: 503,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Retry-After': retryAfter,
      'Cache-Control': 'no-store',
    },
  });
}

// Protect admin routes + serve public pages from the edge cache
export const onRequest = defineMiddleware(async (context, next) => {
  // 0) Redirects 301 (www → non-www, barra final, slugs legacy, query malformada)
  //    antes de la caché y del bloqueo admin.
  const env = context.locals.runtime?.env;
  const seoRedirect = await canonicalRedirect(context.request, env);
  if (seoRedirect) return seoRedirect;

  const { pathname } = new URL(context.request.url);

  // Sondas automáticas comunes (PHP/WordPress/.git/.env): 404 plano sin
  // renderizar el layout completo ni tocar D1.
  if (/\.(?:php|asp|aspx|jsp|cgi)$/i.test(pathname) || /^\/(?:wp-|xmlrpc|\.git|\.env)/i.test(pathname)) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
    });
  }

  // Only protect /admin routes
  let isAdmin = false;
  if (pathname.startsWith('/admin')) {
    const cookie = context.request.headers.get('Cookie') || '';
    const match = cookie.match(/session_token=([^;]+)/);

    if (!match) {
      return context.redirect('/login');
    }

    const jwtSecret = getJwtSecret(context.locals.runtime?.env || {});
    if (!jwtSecret) {
      return context.redirect('/login');
    }

    const payload = await verifyToken(match[1], jwtSecret);
    if (!payload || !payload.isAdmin) {
      return context.redirect('/login');
    }

    // Add user to context
    context.locals.adminUser = payload;
    isAdmin = true;
  }

  const rule =
    !isAdmin && context.request.method === 'GET' ? matchCacheRule(pathname) : null;

  // En Cloudflare Pages/Workers, caches.default está disponible como global nativo
  // (no a través de runtime.caches). El adaptador Astro no lo expone en locals.
  // Durante prerendering (build time) caches no existe → desactivar caché.
  const cache = typeof caches !== 'undefined' ? caches.default : (globalThis as any).caches?.default;

  // 1) Edge cache HIT → respond without running Astro (0 D1 rows read)
  if (rule && cache) {
    try {
      const hit = await cache.match(cacheKeyFor(new URL(context.request.url)));
      if (hit) {
        const headers = new Headers(hit.headers);
        headers.set('X-Cache', 'HIT');
        return new Response(hit.body, {
          status: hit.status,
          headers,
        });
      }
    } catch {
      // Cache unavailable → fall through to origin
    }
  }

  // 2) Render the page. On failure (e.g. D1 quota exhausted) serve the last
  //    good edge copy if we have one, otherwise a friendly 503 — never leak
  //    stack traces or return an empty body. Also treat 5xx responses as
  //    failure (some pages catch errors and Astro returns 500 without throw).
  let response: Response | null = null;
  let renderFailed = false;
  try {
    response = await next();
    if (response.status >= 500) renderFailed = true;
  } catch (err: any) {
    console.error(`[render] ${context.request.method} ${pathname} failed:`, err?.message || err);
    renderFailed = true;
  }

  if (renderFailed) {
    if (response) {
      try { response.body?.cancel(); } catch {}
    }
    if (rule && cache) {
      const stale = await matchStale(cache, new URL(context.request.url));
      if (stale) return stale;
    }
    return unavailableResponse(pathname);
  }
  if (!response) return unavailableResponse(pathname);

  // 3) MISS → store public 200 HTML at the edge (max-age for browsers,
  //    s-maxage for the edge cache; never cache Set-Cookie responses),
  //    plus a long-lived stale backup for origin-failure fallbacks.
  if (rule && cache && response.status === 200 && !response.headers.get('Set-Cookie')) {
    try {
      const headers = new Headers(response.headers);
      headers.set(
        'Cache-Control',
        `public, s-maxage=${rule.sMaxAge}, max-age=${Math.min(60, rule.sMaxAge)}`
      );
      headers.set('X-Cache', 'MISS');
      const outgoing = new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });

      // Cache primary and stale entries sequentially to avoid body consumption issues
      try {
        await cache.put(cacheKeyFor(new URL(context.request.url)), outgoing.clone());
      } catch (e) {
        console.error('[cache] primary put failed:', e?.message || e);
      }

      const staleHeaders = new Headers(headers);
      staleHeaders.set('Cache-Control', `public, s-maxage=${STALE_TTL}, max-age=0`);
      try {
        await cache.put(
          staleKeyFor(new URL(context.request.url)),
          new Response(outgoing.clone().body, {
            status: outgoing.status,
            statusText: outgoing.statusText,
            headers: staleHeaders,
          })
        );
      } catch (e) {
        console.error('[cache] stale put failed:', e?.message || e);
      }

      return outgoing;
    } catch {
      return response;
    }
  }

  return response;
});
