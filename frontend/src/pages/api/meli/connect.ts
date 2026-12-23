import type { APIRoute } from "astro";
import { requireAdmin, unauthorized } from "../../../lib/admin-auth";
import { checkRateLimit } from "../../../lib/rate-limit";

// GET /api/meli/connect — inicia el OAuth de Mercado Libre. Genera un state
// aleatorio (cookie HttpOnly, 10 min) y redirige a la pantalla de autorización.
export const GET: APIRoute = async ({ locals, request }) => {
  const auth = await requireAdmin(locals, request);
  if (!auth) return unauthorized();

  const env = locals.runtime.env as { ML_CLIENT_ID?: string };
  const clientId = env.ML_CLIENT_ID;
  if (!clientId) {
    return new Response(JSON.stringify({ error: "ML_CLIENT_ID no configurado" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rl = checkRateLimit(`meli-connect:${auth.user.id}:${ip}`, 10, 60000);
  if (!rl.allowed) {
    return new Response(JSON.stringify({ error: "Demasiadas solicitudes", resetIn: rl.resetIn }), {
      status: 429,
      headers: { "Content-Type": "application/json" },
    });
  }

  const state = crypto.randomUUID();
  const redirectUri = "https://lanuscomputacion.com/api/auth/ml-callback";

  // PKCE (RFC 7636): ML exige code_verifier en el intercambio de token.
  // El verifier vive en una cookie HttpOnly de 10 min; solo se envía a ML el
  // code_challenge = BASE64URL(SHA-256(verifier)).
  const verifierBytes = crypto.getRandomValues(new Uint8Array(32));
  const verifier = base64Url(verifierBytes);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = base64Url(new Uint8Array(digest));

  const authUrl = new URL("https://auth.mercadolibre.com.ar/authorization");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  const headers = new Headers({ Location: authUrl.toString() });
  headers.append("Set-Cookie", `meli_oauth_state=${state}; HttpOnly; SameSite=Lax; Path=/; Max-Age=600`);
  headers.append("Set-Cookie", `meli_oauth_verifier=${verifier}; HttpOnly; SameSite=Lax; Path=/; Max-Age=600`);

  return new Response(null, { status: 302, headers });
};

function base64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
