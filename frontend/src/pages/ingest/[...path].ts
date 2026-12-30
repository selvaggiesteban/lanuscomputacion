import type { APIRoute } from "astro";
import { POSTHOG_CONFIG } from "../../lib/posthog-config";

// Proxy anti-adblock: /ingest/* → host de PostHog (eu/us). Mismo dominio que
// la tienda, así los bloqueadores no lo filtran. Reenvía método, query, body y
// headers útiles; la respuesta se devuelve streameados.
// Rutas usadas por posthog-js: /e/ (eventos), /batch/, /s/ (session recording),
// /decide/ (flags/config).

const UPSTREAM = POSTHOG_CONFIG.host.replace(/\/$/, "");

export const ALL: APIRoute = async ({ request, params }) => {
  const url = new URL(request.url);
  const path = (params as { path?: string }).path ?? "";
  const target = `${UPSTREAM}/${path}${url.search}`;

  const headers = new Headers();
  for (const [k, v] of request.headers.entries()) {
    if (/^(host|origin|referer|cookie)$/i.test(k)) continue;
    headers.set(k, v);
  }

  const hasBody = !["GET", "HEAD"].includes(request.method.toUpperCase());
  const body = hasBody ? await request.arrayBuffer() : undefined;

  const res = await fetch(target, {
    method: request.method.toUpperCase(),
    headers,
    body,
    redirect: "manual",
  });

  const out = new Headers(res.headers);
  out.set("Cache-Control", "no-store");
  // Same-origin: no se necesita CORS, pero se deja explícito por claridad.
  out.set("Access-Control-Allow-Origin", url.origin);

  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
};