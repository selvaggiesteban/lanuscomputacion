# Plan de Acción SEO 90 días — Lanús Computación (ene–mar 2027)

**Fecha:** 24/12/2026
**Marco:** tipos de SEO + etapas + KPIs + cronograma 90 días (framework estándar), aplicado a `lanuscomputacion.com`
**Basado en:** `DIAGNOSTICO_GOOGLE_SEARCH_CONSOLE.md` (18/11/2026), `PLAN_SEO_DICIEMBRE_2026.md` (09/12/2026) y verificación de código al 24/12/2026
**Perfil del sitio:** web **existente** con autoridad y catálogo grande ya publicada → la estrategia es *corregir y capitalizar*, no construir desde cero.

---

## 0. Resumen ejecutivo

| Dimensión | Estado |
|---|---|
| Indexación | 🔴 15/2.196 productos indexados (0,7%) al 18/11; fixes de canonical/redirect 301/404 desplegados desde nov — efecto aún por medir |
| Duplicados | 🔴 1.690 páginas "Duplicada sin versión canónica" (12/11) — canonicals ya en producción; tendencia por medir |
| Structured data | 🟠 GTIN inválido en ~90 productos (P2), sin `shippingDetails` ni `hasMerchantReturnPolicy` (P3/P4) → bloquea Merchant Listings |
| Sitemap/robots | 🟠 `lastmod` = fecha del request (P1); sin `robots.txt` propio (P5) |
| Contenidos | 🟠 Blog estancado desde sept 2026 (10 artículos); sin cluster de combos/landings estacionales publicado |
| Local | 🟢 Cluster local ganado con blog ("computación en lanús"); Google Business Profile sin actualizar desde entonces |
| Autoridad | 🔴 Sin estrategia de backlinks; sin sistema de reseñas (no inventar `aggregateRating`) |
| Canal extra | 🟢 Catálogo sincronizado con Mercado Libre (dic 2026): presencia transaccional adicional que refuerza marca y menciones |

**La palanca grande del trimestre:** cerrar el bloque técnico heredado (P1–P5, ~1 semana) + publicar landings/contenido con demanda real + medición disciplinada en GSC. El catálogo ya está; lo que falta es que Google lo vea y que existan razones para rankear fuera de las fichas de producto.

---

## 1. Los 6 tipos de SEO aplicados al sitio

| Tipo | Estado en lanuscomputacion | Acciones clave del plan |
|---|---|---|
| **On Page** | 🟡 Titles/metas/H1 existen y son consistentes; faltan afinar por intención y enlazado interno hacia landings | Etapa 3: metas por plantilla categoría/combo, enlazado interno producto↔categoría↔blog |
| **Off Page** | 🔴 Sin estrategia activa | Etapa 5: backlinks locales (proveedores,ELIT?, medios lanenses), menciones de marca, directorios |
| **Técnico** | 🟠 Lo más avanzado (canonicals, 301, 404 fantasmas, cache edge, sitemap) pero con P1–P5 abiertos | Etapa 2: cerrar P1–P5 + CWV + GSC |
| **Local** | 🟢 Blog local rankeando; GBP desactualizado | Etapa 3/5: GBP activo (posts, fotos, horarios), NAP consistente, directorios |
| **Contenidos** | 🟠 10 artículos, ninguno desde sept 2026 | Etapa 4: cluster guías de compra + landings estacionales/vuelta a clases |
| **Imágenes y videos** | 🟡 Thumbnails de ELIT con nombres opacos; sin ALT sistemático; sin video | Etapa 3: ALT descriptivo en fichas y blog; evaluar videos cortos de combos (YouTube + embed) |

---

## 2. Etapas (track "web existente")

### Etapa 1 — Auditoría (✔ hecha, actualizar mensualmente)
- [x] Diagnóstico GSC 18/11 + verificación de código 09/12 + este plan.
- [ ] Refrescar baseline cada 15 días desde GSC (índices, duplicados, errores Product/Merchant).
- Herramientas: GSC (acceso del titular), PageSpeed Insights, cobertura D1 en Cloudflare Analytics.

### Etapa 2 — Correcciones técnicas (herencia P1–P5, ~1 semana de esfuerzo)
| # | Tarea | Archivo | Ref |
|---|---|---|---|
| 2.1 | `lastmod` real por producto (`last_api_update` → fallback `created_at`) | `sitemap.xml.ts` | P1 |
| 2.2 | Omitir `gtin13` si EAN inválido — **reutilizar `isValidEan()` de `lib/meli-mapper.ts`** (ya validado en el sync ML) | `producto/[slug].astro:59` | P2 |
| 2.3 | `shippingDetails` en `offers` (AR, handling 1–2d, transit 1–3d, cut-off 14:00) | `producto/[slug].astro` | P3 |
| 2.4 | `hasMerchantReturnPolicy` (30 días, alineado con `politica-de-devoluciones.astro`) | `producto/[slug].astro` | P4 |
| 2.5 | `robots.txt` propio: Disallow `/favoritos/ /carrito/ /checkout/ /api/ /admin/ /login /register /perfil /compras` + categorías fantasmas; coordinar con managed robots de Cloudflare | nuevo `pages/robots.txt.ts` | P5 |
| 2.6 | Normalizar EAN `"0"`→`null` + checksum en origen | `workers/sync-elit/src/normalizer.ts` | P6 |
| 2.7 | Medir Core Web Vitals en 5 plantillas (home, categoría, producto, blog, combos) y fijar baseline | PageSpeed Insights | — |

**Criterio de salida:** 0 errores críticos de Product en Rich Results Test sobre 5 productos; sitemap con `lastmod` diferenciado; robots.txt activo sin pisar content-signals.

> **Estado (24/12/2026):** 2.1–2.6 **desplegados y verificados en producción** (commit `7d0fa60` frontend + worker sync-elit `f1c46934`):
> `lastmod` por producto con `last_api_update`→`created_at`; `gtin13` condicional con checksum EAN-13 (`lib/ean.ts`);
> `shippingDetails` + `hasMerchantReturnPolicy` + seller url en el JSON-LD de producto; `robots.txt` propio
> (Cloudflare lo fusiona prependiendo su bloque managed — comportamiento documentado, no pisado);
> EAN inválido → `null` en origen (sync-elit). Pendiente 2.7 (CWV): PSI API sin key devuelve 429;
> usar CrUX o API key cuando corresponda.

### Etapa 3 — On Page + Local (semanas 3–5)
| # | Tarea | Detalle |
|---|---|---|
| 3.1 | Metas por intención en categorías: title/description con keyword principal + Long-tail ("comprar X en Lanús") | `categoria/[slug].astro` |
| 3.2 | ALT sistemático en imágenes de producto y blog: `{marca} {modelo} — {categoría}` | plantillas + contenido |
| 3.3 | Enlazado interno: cada ficha → categoría padre + 2 relacionados; cada post → 2–3 fichas/landings | plantillas |
| 3.4 | Google Business Profile: 2 posts/mes, fotos del local, horarios especiales, responder reseñas | GBP |
| 3.5 | NAP consistente (nombre/dirección/teléfono) en footer, contacto y directorios | `Footer.astro`, `contacto.astro` |

### Etapa 4 — Contenidos (semanas 5–9)
| # | Contenido | Keyword objetivo |
|---|---|---|
| 4.1 | Guía: "Cómo elegir notebook para estudio/trabajo en 2027" | notebook para estudiantes / notebook oficina |
| 4.2 | Guía: "PC gamer por presupuesto: 5 builds reales con precios" | pc gamer argentina / build pc presupuesto |
| 4.3 | Guía: "Tinta y tóner: cuándo conviene impresora vs cartucho original" | tinta impresora lanús / tóner brother |
| 4.4 | Landing estacional "Vuelta a clases 2027" (hub + combos NBK) | vuelta a clases tecnologia |
| 4.5 | FAQ extendido con `FAQPage` schema en `/preguntas-frecuentes` | preguntas frecuentes computación |
| 4.6 | Ritmo comprometido: **2 posts/mes** + 1 landing estacional/trimestre | — |

### Etapa 5 — Off Page / Autoridad (semanas 7–12)
| # | Acción | Detalle |
|---|---|---|
| 5.1 | Backlinks locales: medios y blogs de Lanús/amba (notas con enlace al local o guías) | 3–5 enlaces/mes |
| 5.2 | Directorios y marketplaces locales donde ya se presencia (GBP, Google Maps, FB) | NAP idéntico |
| 5.3 | Menciones: participar en foros/comunidades de hardware AR cuando aparezca consulta del rubro | orgánico |
| 5.4 | Sistema de reseñas real (P7): UI + API + moderación → habilita `aggregateRating` honesto | hito Q2 |

### Etapa 6 — Medición y ajuste (continuo)
- Reporte quincenal GSC: indexados, duplicados, errores, CTR por plantilla.
- Reporte mensual: tráfico orgánico (GA4 o logs), posiciones top-10, conversiones orgánicas (pedidos atribuidos).
- Ajuste trimestral: doble o bajar la apuesta por plantilla según datos.

---

## 3. Cronograma 90 días (1 ene – 31 mar 2027)

| Período | Foco (framework) | Entregables concretos |
|---|---|---|
| **Días 1–15** (1–15 ene) | Auditoría → **adaptado: cierre técnico P1–P5** | 2.1–2.7 desplegados; baseline GSC fresco; CWV baseline |
| **Días 16–30** (16–31 ene) | Correcciones técnicas → **On Page + Local** | 3.1–3.5; GBP reactivo; ALT en top 200 fichas |
| **Días 31–45** (1–15 feb) | On Page → **Contenidos 1/3** | 4.1, 4.2 publicados; enlazado interno activo |
| **Días 46–60** (16–29 feb) | Contenidos + backlinks | 4.3, 4.5; 4.4 landing vuelta a clases; primeros 3 backlinks locales |
| **Días 61–75** (1–15 mar) | Off Page | 5.1–5.3 en ritmo; reseñas: diseño del sistema (5.4) |
| **Días 76–90** (16–31 mar) | Medición y ajustes | Reporte trimestre; replan Q2 (reseñas, clusters ganadores) |

---

## 4. KPIs

| KPI | Baseline (18/11) | Día 45 (15 feb) | Día 90 (31 mar) | Fuente |
|---|---|---|---|---|
| Productos indexados | 15 | > 400 | > 1.200 | GSC Cobertura |
| "Duplicada sin canónico" | 1.690 | < 400 | < 100 | GSC Cobertura |
| Errores GTIN en Product | ~90 | 0 | 0 | GSC Mejoras |
| Merchant Listings elegibles | 0 | > 200 | > 800 | GSC Merchant |
| Posts/páginas nuevas publicadas | 0 desde sept | 3 | 6 + 1 landing | Blog/landings |
| Backlinks locales nuevos | ~0 | 3 | 8 | Ahrefs/free o GSC enlaces |
| CWV (plantilla producto) | sin medir | medido y > P75 en LCP/CLS/INP | sostenido | PSI / CrUX |
| Tráfico orgánico (sesiones/mes) | sin baseline GA4 | baseline fijado | +30% vs baseline | GA4/analytics |

> Sin acceso GSC desde herramientas de agente: los lectureros los toma el titular del property o se exportan manualmente cada quincena.

---

## 5. Checklist de implementación (adaptado)

**Auditoría y estrategia**
- [x] Auditoría SEO inicial (diagnóstico GSC + verificación de código)
- [ ] Investigación de palabras clave (proceso manual: autocomplete Google + ML + preguntas frecuentes)
- [ ] Análisis de competidores (3 tiendas AR: Mercado Libre shops, Full4HARD?, etc.)
- [x] Definición de objetivos y KPI (tabla §4)

**SEO On Page**
- [x] Optimización de títulos y metadescripciones (base existente; refinar por plantilla en 3.1)
- [x] Optimización de encabezados (H1 únicos por plantilla)
- [ ] Optimización de imágenes (ALT sistemático, 3.2)
- [ ] Mejora de contenidos (ritmo 2 posts/mes, 4.1–4.3)
- [x] Enlazado interno (producto↔categoría; ampliar en 3.3)

**SEO Técnico**
- [x] Revisión de indexación (GSC 18/11 + refresco quincenal)
- [ ] Optimización de velocidad (CWV baseline + fixes, 2.7)
- [x] Configuración de sitemap y robots.txt (P1 + P5 — desplegado 24/12/2026, commit `7d0fa60`)
- [x] Revisión de errores y redirecciones (301 www→non-www, 404 fantasmas)
- [x] Adaptación móvil (plantillas responsive)

**Autoridad y seguimiento**
- [ ] Estrategia de backlinks (5.1–5.3)
- [ ] Configuración de Search Console y Analytics (verificar propiedad GSC activa + GA4/analítica conectada)
- [ ] Seguimiento de tráfico y posiciones (reporte quincenal)
- [ ] Informe de resultados (reporte trimestral día 90)

---

## 6. Web existente vs. web nueva (nota estratégica)

Lanus Computación es **web existente**: tiene catálogo (~2.300 SKUs), historial de dominio, cluster local ya ganado y canal ML activo. La estrategia correcta es **capitalizar**, no reconstruir:

| Aspecto | Decisión para lanus |
|---|---|
| Prioridad | Corregir indexación/duplicados heredados y dar razones de ranking fuera de fichas |
| Keywords | Ampliar las que ya rankean (local + categoría) antes que perseguir head terms nacionales |
| Contenidos | Crear cluster de guías que enlacen al catálogo; no blog genérico |
| Autoridad | Backlinks locales reales > volumen de enlaces nacionales |
| Indexación | Depurar duplicates ya corregidos + solicitar re-indexación del catálogo tras P1–P5 |
| Medición | Aprovechar histórico GSC existente (trend > fotografía) |

---

## 7. Riesgos y dependencias

- **Acceso GSC/GA4:** el agente no tiene permiso sobre el property; alguien del titular debe leer/exportar cada quincena (o compartir acceso read-only).
- **Cuota D1:** landings y contenido nuevo deben usar las funciones cacheadas existentes (`getCached*`, Cache API TTL 5–15 min); el incidente de 5M filas/día no debe repetirse con tráfico nuevo.
- **GSC managed robots vs robots.txt propio:** probar en preview antes de producción para no pisar content-signals.
- **Reseñas:** no publicar `aggregateRating` hasta tener sistema real (P7/5.4); Google penaliza datos inventados.
- **Contenido:** el ritmo de 2 posts/mes requiere decisión de quién escribe (interno vs agencia); sin eso, la Etapa 4 se desliza y el plan pierde efecto.
- **Estacionalidad:** enero–marzo tiene vuelta a clases (feb-mar) como pico de demanda real: la landing 4.4 debe estar viva antes del 15 feb.

---

## 8. Próximos pasos inmediatos (primera semana de enero)

1. **2.1 + 2.2**: `lastmod` real + GTIN válido (reutilizando `isValidEan`) — 2 h, desbloquean errores ya reportados por GSC.
2. **2.3 + 2.4**: `shippingDetails` + `hasMerchantReturnPolicy` — habilitan Merchant Listings en todo el catálogo indexado.
3. **2.5**: robots.txt propio coordinado con Cloudflare.
4. **Baseline GSC fresco** (titular): indexados y duplicados post-canonicals (nov–dic) para fijar línea de partida real del trimestre.
5. **Agendar lectura quincenal** de GSC (dueño: titular) con plantilla de reporte (KPIs §4).