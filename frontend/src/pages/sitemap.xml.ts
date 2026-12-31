import type { APIRoute } from "astro";
import type { D1Database } from "@cloudflare/workers-types";
import { getAllCategoriesTree } from "../lib/d1";

const BASE_URL = "https://lanuscomputacion.com";

// Páginas estáticas indexables. Sin /nfc/guia ni páginas de cuenta/recuperación
// (el login/registro/recuperación no deben estar en el sitemap).
const STATIC_PAGES: { path: string; changefreq: string; priority: string }[] = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/categoria/todas", changefreq: "daily", priority: "0.9" },
  { path: "/ofertas", changefreq: "daily", priority: "0.8" },
  { path: "/lista", changefreq: "daily", priority: "0.8" },
  { path: "/servicios", changefreq: "monthly", priority: "0.8" },
  { path: "/servicios/diseno-web", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/posicionamiento-web", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/mantenimiento-web", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/reparacion-de-computadoras", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/servicio-tecnico-de-pc", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/agencia-marketing-digital-lan%C3%BAs", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/agencia-marketing-digital-amba", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/programacion", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/desarrollo-web", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/desarrollo-de-aplicaciones", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/desarrollo-de-sitios-webs", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/e-commerce", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/automatizaciones-ia", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/productos-de-tecnologia", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/suite-de-ofimatica", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/gestion-de-google-ads", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/gestion-de-meta-ads", changefreq: "monthly", priority: "0.7" },
  { path: "/servicios/contacto", changefreq: "monthly", priority: "0.6" },
  { path: "/como-comprar", changefreq: "monthly", priority: "0.6" },
  { path: "/preguntas-frecuentes", changefreq: "monthly", priority: "0.6" },
  { path: "/contacto", changefreq: "monthly", priority: "0.6" },
  { path: "/b2b", changefreq: "monthly", priority: "0.6" },
  { path: "/politica-de-devoluciones", changefreq: "yearly", priority: "0.3" },
  { path: "/politicas-de-privacidad", changefreq: "yearly", priority: "0.3" },
  { path: "/politicas-de-cookies", changefreq: "yearly", priority: "0.3" },
  { path: "/politicas-de-envios-y-devoluciones", changefreq: "yearly", priority: "0.3" },
  { path: "/blog", changefreq: "weekly", priority: "0.8" },
];

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function isoDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const normalized = value.includes("T")
    ? value
    : value.includes(" ")
      ? value.replace(" ", "T") + "Z"
      : value + "T00:00:00Z";
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export const GET: APIRoute = async ({ locals }) => {
  const DB = locals.runtime.env.DB as D1Database;

  // Solo productos publicados (los archivados tienen noindex y no deben
  // aparecer en el sitemap).
  let products: { slug: string; last_api_update: string | null; created_at: string | null }[] = [];
  try {
    const { results } = await DB.prepare(
      "SELECT slug, last_api_update, created_at FROM products WHERE status = 'published' ORDER BY last_api_update DESC"
    ).all<{ slug: string; last_api_update: string | null; created_at: string | null }>();
    products = results || [];
  } catch (e) {
    console.error("D1 Error in sitemap.xml.ts (products):", e);
    products = [];
  }

  // Solo categorías y subcategorías con productos (mismo árbol filtrado que el
  // menú y el breadcrumb). Las categorías vacías responden 404.
  let categories: { slug: string }[] = [];
  try {
    const tree = await getAllCategoriesTree(DB);
    categories = tree.flatMap((parent) => [parent, ...parent.subcategories]).map((c) => ({ slug: c.slug }));
  } catch (e) {
    console.error("D1 Error in sitemap.xml.ts (categories):", e);
    categories = [];
  }

  let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
`;

  for (const page of STATIC_PAGES) {
    sitemap += `  <url>
    <loc>${BASE_URL}${page.path}</loc>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>
`;
  }

  for (const cat of categories) {
    sitemap += `  <url>
    <loc>${BASE_URL}/categoria/${xmlEscape(cat.slug)}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
`;
  }

  for (const product of products) {
    const lastmod = isoDate(product.last_api_update) ?? isoDate(product.created_at);
    const lastmodTag = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : "";
    sitemap += `  <url>
    <loc>${BASE_URL}/producto/${xmlEscape(product.slug)}</loc>${lastmodTag}
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>
`;
  }

  sitemap += `</urlset>`;

  return new Response(sitemap, {
    status: 200,
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
