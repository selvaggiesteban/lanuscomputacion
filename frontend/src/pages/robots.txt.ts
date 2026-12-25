import type { APIRoute } from "astro";

// robots.txt propio (P5 del diagnóstico SEO): bloquea rutas privadas y de
// cuenta que no deben indexarse ni rastreararse. Las categorías fantasma ya
// devuelven 404 en la app, por eso no necesitan Disallow.
// OJO: si Cloudflare tiene "managed robots.txt" activo en el zone, puede pisar
// este archivo — verificar/ desactivar en el dashboard si no se refleja.
export const GET: APIRoute = () => {
  const body = [
    "User-agent: *",
    "Disallow: /admin/",
    "Disallow: /api/",
    "Disallow: /carrito/",
    "Disallow: /checkout/",
    "Disallow: /favoritos/",
    "Disallow: /login",
    "Disallow: /register",
    "Disallow: /perfil",
    "Disallow: /compras/",
    "Disallow: /notificaciones/",
    "Disallow: /restablecer-contrasena",
    "Disallow: /olvidaste-contrasena",
    "",
    "Allow: /",
    "",
    "Sitemap: https://lanuscomputacion.com/sitemap-index.xml",
    "",
  ].join("\n");

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};