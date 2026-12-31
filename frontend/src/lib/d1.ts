import { getSubcategoryFilterValues, normalizeCategoryText } from './categories';

export type Product = {
  id: string;
  external_id: string;
  title: string;
  slug: string;
  description: string;
  category_id: string;
  category_name: string;
  subcategory_name: string;
  status: string;
  price: number;
  cost_price: number;
  original_price: number | null;
  currency: string;
  dollar_rate: number;
  brand: string;
  ean: string;
  available_qty: number;
  permalink: string;
  thumbnail: string;
  provider: string;
  provider_store: string;
  free_shipping: number;
  sku: string;
  iva_pct: number;
  internal_tax_pct: number;
  // Ítem publicado en Mercado Libre (migración 021). Opcional: columnas nuevas
  // y queries antiguas (SELECT *) pueden no traerlas.
  ml_item_id?: string | null;
  // Categoría MLA asignada / override manual (migración 021).
  ml_category_id?: string | null;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  level: number;
  picture: string;
  total_items: number;
};

// ── Edge cache para facetas del catálogo (protección de cuota D1) ──────────
// Conteo de productos, facet de marcas, árbol de categorías y rango de precios
// cambian como máximo con cada sync horario de Mercado Libre, así que se
// guardan en el Cache API del edge y no se re-ejecutan contra D1 en cada
// render (cada uno escanea products completa ≈ 2.000 filas leídas).
export async function cachedFacet<T>(cacheKey: string, ttlSeconds: number, compute: () => Promise<T>): Promise<T> {
  // En Cloudflare Pages/Workers, caches.default es global nativo
  // Durante prerendering (build time) caches no existe → desactivar caché.
  const cache = typeof caches !== 'undefined' ? caches.default : (globalThis as any).caches?.default;
  if (!cache) return compute();

  const req = new Request(new URL(`/__facet${cacheKey}`, 'https://lanuscomputacion.com'));
  try {
    const hit = await cache.match(req);
    if (hit) return (await hit.json()) as T;
  } catch {
    // Caché no disponible → calcular de todos modos
  }

  const value = await compute();
  try {
    await cache.put(
      req,
      new Response(JSON.stringify(value), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': `public, s-maxage=${ttlSeconds}, max-age=0`,
        },
      }),
    );
  } catch {
    // Si el put falla igual devolvemos el valor calculado
  }
  return value;
};

// ── Cached categories tree (evita doble query en Header + MegaMenu) ─────────
// El árbol de categorías cambia solo con sync horario de ML → cache 1 hora en edge.
export async function getCachedCategoriesTree(db: D1Database): Promise<CategoryTree[]> {
  const cache = typeof caches !== 'undefined' ? caches.default : (globalThis as any).caches?.default;
  // v2: árbol filtrado (solo categorías/subcategorías con productos).
  const cacheKey = '/__categories/tree/v2';
  const ttlSeconds = 3600; // 1 hora

  if (cache) {
    try {
      const req = new Request(new URL(cacheKey, 'https://lanuscomputacion.com'));
      const hit = await cache.match(req);
      if (hit) return (await hit.json()) as CategoryTree[];
    } catch {
      // Cache unavailable → fallback to DB
    }
  }

  const value = await getAllCategoriesTree(db);

  if (cache) {
    try {
      const req = new Request(new URL(cacheKey, 'https://lanuscomputacion.com'));
      await cache.put(
        req,
        new Response(JSON.stringify(value), {
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': `public, s-maxage=${ttlSeconds}, max-age=0`,
          },
        }),
      );
    } catch {
      // Cache put failed → return value anyway
    }
  }
  return value;
};

// Las subcategorías se filtran por uno o varios valores de subcategory_name
// (ID nuevo, slug o alias legacy). Ver lib/categories.ts.
function buildSubcategoryClause(subcategory?: string | string[]): { clause: string; binds: string[] } {
  if (!subcategory) return { clause: '', binds: [] };
  const values = (Array.isArray(subcategory) ? subcategory : [subcategory])
    .map((v) => String(v ?? '').trim())
    .filter((v) => v && v !== 'todas');
  if (values.length === 0) return { clause: '', binds: [] };
  return {
    clause: ` AND subcategory_name IN (${values.map(() => '?').join(', ')})`,
    binds: values,
  };
}

export async function getProducts(db: D1Database, options?: {
  limit?: number;
  offset?: number;
  category?: string;
  subcategory?: string | string[];
  brand?: string;
  search?: string;
  store?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  includeArchived?: boolean;
}): Promise<Product[]> {
  let sql = `SELECT id, title, slug, price, cost_price, thumbnail, category_id, category_name, subcategory_name, available_qty, dollar_rate, brand, free_shipping, provider_store, iva_pct, internal_tax_pct, status, ml_item_id, ml_category_id FROM products WHERE ${options?.includeArchived ? "status IN ('published','archived')" : "status = 'published'"}`;
  const binds: any[] = [];

  if (options?.category && options.category !== 'todas') {
    sql += " AND category_id = ?";
    binds.push(options.category);
  }
  const subcategoryFilter = buildSubcategoryClause(options?.subcategory);
  if (subcategoryFilter.clause) {
    sql += subcategoryFilter.clause;
    binds.push(...subcategoryFilter.binds);
  }
  if (options?.brand) {
    sql += " AND brand = ?";
    binds.push(options.brand);
  }
  if (options?.search) {
    sql += " AND (title LIKE ? OR brand LIKE ? OR ean LIKE ?)";
    const term = `%${options.search}%`;
    binds.push(term, term, term);
  }
  if (options?.store) {
    sql += " AND provider_store = ?";
    binds.push(options.store);
  }
  if (options?.minPrice && options.minPrice > 0) {
    sql += " AND price >= ?";
    binds.push(options.minPrice);
  }
  if (options?.maxPrice && options.maxPrice > 0) {
    sql += " AND price <= ?";
    binds.push(options.maxPrice);
  }

  switch (options?.sort) {
    case 'price_asc': sql += " ORDER BY price ASC"; break;
    case 'price_desc': sql += " ORDER BY price DESC"; break;
    case 'newest': sql += " ORDER BY created_at DESC"; break;
    default: sql += " ORDER BY available_qty DESC, created_at DESC"; break;
  }

  if (options?.limit) {
    sql += " LIMIT ?";
    binds.push(options.limit);
  }
  if (options?.offset) {
    sql += " OFFSET ?";
    binds.push(options.offset);
  }

  let results: Product[] = [];
  try {
    const res = await db.prepare(sql).bind(...binds).all<Product>();
    results = res.results ?? [];
  } catch (err) {
    // Degradación puntual: si la migración 021 (columnas ml_*) todavía no se
    // aplicó, seguimos sirviendo el catálogo sin ellas en vez de romper la página.
    if (!String(err).includes("ml_item_id")) throw err;
    const legacySql = sql.replace(", ml_item_id, ml_category_id FROM", " FROM");
    const res = await db.prepare(legacySql).bind(...binds).all<Product>();
    results = res.results ?? [];
  }
  return results;
}

export async function getProductBySlug(db: D1Database, slug: string): Promise<Product | null> {
  const result = await db.prepare(
    "SELECT * FROM products WHERE slug = ? AND status IN ('published','archived')",
  ).bind(slug).first<Product>();
  return result ?? null;
}

export async function getCategories(db: D1Database): Promise<Category[]> {
  const { results } = await db.prepare(
    `SELECT c.id, c.name, c.slug, c.parent_id, c.level, c.picture
     FROM categories c
     WHERE c.is_active = 1 AND c.parent_id IS NULL
     ORDER BY c.name`,
  ).all<Category>();

  return results ?? [];
}

export async function getAllCategoriesFlat(db: D1Database): Promise<Category[]> {
  const { results } = await db.prepare(
    `SELECT c.id, c.name, c.slug, c.parent_id, c.level, c.picture
     FROM categories c
     WHERE c.is_active = 1
     ORDER BY c.parent_id, c.name`,
  ).all<Category>();
  return results ?? [];
}

export type CategoryTree = Category & { subcategories: Category[] };

export async function getAllCategoriesTree(db: D1Database): Promise<CategoryTree[]> {
  const flat = await getAllCategoriesFlat(db);
  const parents = flat.filter(c => c.parent_id === null);
  const childrenMap = new Map<string, Category[]>();

  for (const cat of flat) {
    if (cat.parent_id) {
      const list = childrenMap.get(cat.parent_id) ?? [];
      list.push(cat);
      childrenMap.set(cat.parent_id, list);
    }
  }

  // Conteo real por categoría/subcategoría (incluye legacy y archivados, igual
  // que el listado). Se usa para ocultar del menú y del sitemap las categorías
  // vacías (ej. monitores-accesorios, celulares-smartphones) y para que el
  // breadcrumb no linkee a páginas que devuelven 404.
  let countRows: { category_id: string; subcategory_name: string | null; n: number }[] = [];
  try {
    const res = await db.prepare(
      `SELECT category_id, subcategory_name, COUNT(*) AS n
         FROM products
        WHERE status IN ('published', 'archived')
        GROUP BY category_id, subcategory_name`,
    ).all<{ category_id: string; subcategory_name: string | null; n: number }>();
    countRows = res.results ?? [];
  } catch (e) {
    console.error('[categories] Error counting products:', e);
    return parents.map(p => ({
      ...p,
      subcategories: childrenMap.get(p.id) ?? [],
    }));
  }

  const parentCounts = new Map<string, number>();
  for (const row of countRows) {
    const key = String(row.category_id ?? '');
    if (!key) continue;
    parentCounts.set(key, (parentCounts.get(key) ?? 0) + Number(row.n || 0));
  }

  const subCounts = new Map<string, number>();
  for (const parent of parents) {
    const children = childrenMap.get(parent.id) ?? [];
    if (children.length === 0) continue;

    const valueToChild = new Map<string, string>();
    for (const child of children) {
      for (const value of getSubcategoryFilterValues(child)) {
        const normalized = normalizeCategoryText(value);
        if (normalized) valueToChild.set(normalized, child.id);
      }
    }

    for (const row of countRows) {
      if (String(row.category_id ?? '') !== parent.id) continue;
      const normalized = normalizeCategoryText(row.subcategory_name);
      const childId = valueToChild.get(normalized);
      if (childId) {
        subCounts.set(childId, (subCounts.get(childId) ?? 0) + Number(row.n || 0));
      }
    }
  }

  return parents
    .map(p => {
      const total = parentCounts.get(p.id) ?? 0;
      const subcategories = (childrenMap.get(p.id) ?? [])
        .map(c => ({ ...c, total_items: subCounts.get(c.id) ?? 0 }))
        .filter(c => (c.total_items ?? 0) > 0);
      return { ...p, total_items: total, subcategories };
    })
    .filter(p => (p.total_items ?? 0) > 0);
}

export async function getAllCategoriesWithChildren(db: D1Database): Promise<(Category & { children: Category[] })[]> {
  const tree = await getAllCategoriesTree(db);
  return tree.map(t => ({ ...t, children: t.subcategories }));
}

export async function getSubcategories(db: D1Database, parentId: string): Promise<Category[]> {
  const { results } = await db.prepare(
    `SELECT c.id, c.name, c.slug, c.parent_id, c.level, c.picture
     FROM categories c
     WHERE c.is_active = 1 AND c.parent_id = ?
     ORDER BY c.name`,
  ).bind(parentId).all<Category>();

  return results ?? [];
}

export async function getCategoryBySlug(db: D1Database, slug: string): Promise<Category | null> {
  const result = await db.prepare(
    `SELECT c.id, c.name, c.slug, c.parent_id, c.level, c.picture
     FROM categories c
     WHERE c.slug = ? AND c.is_active = 1`,
  ).bind(slug).first<Category>();
  return result ?? null;
}

export async function getCategoryById(db: D1Database, id: string): Promise<Category | null> {
  const result = await db.prepare(
    `SELECT c.id, c.name, c.slug, c.parent_id, c.level, c.picture
     FROM categories c
     WHERE c.id = ? AND c.is_active = 1`,
  ).bind(id).first<Category>();
  return result ?? null;
}

export async function getProductCount(db: D1Database, category?: string, subcategory?: string | string[], brand?: string, includeArchived?: boolean): Promise<number> {
  let sql = `SELECT COUNT(*) as count FROM products WHERE ${includeArchived ? "status IN ('published','archived')" : "status = 'published'"}`;
  const binds: any[] = [];

  if (category && category !== 'todas') {
    sql += " AND category_id = ?";
    binds.push(category);
  }
  const subcategoryFilter = buildSubcategoryClause(subcategory);
  if (subcategoryFilter.clause) {
    sql += subcategoryFilter.clause;
    binds.push(...subcategoryFilter.binds);
  }
  if (brand) {
    sql += " AND brand = ?";
    binds.push(brand);
  }

  const result = await db.prepare(sql).bind(...binds).first<{ count: number }>();
  return result?.count ?? 0;
}

export async function getBrandsByCategory(db: D1Database, categoryId?: string, subcategory?: string | string[], includeArchived?: boolean): Promise<{ brand: string; count: number }[]> {
  let sql = `SELECT brand, COUNT(*) as count FROM products WHERE ${includeArchived ? "status IN ('published','archived')" : "status = 'published'"} AND brand IS NOT NULL AND brand != ''`;
  const binds: any[] = [];

  if (categoryId && categoryId !== 'todas') {
    sql += " AND category_id = ?";
    binds.push(categoryId);
  }
  const subcategoryFilter = buildSubcategoryClause(subcategory);
  if (subcategoryFilter.clause) {
    sql += subcategoryFilter.clause;
    binds.push(...subcategoryFilter.binds);
  }

  sql += " GROUP BY brand ORDER BY count DESC LIMIT 20";

  const { results } = await db.prepare(sql).bind(...binds).all<{ brand: string; count: number }>();
  return results ?? [];
}

export type Order = {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  address: string | null;
  total_price: number;
  status: string;
  mp_preference_id: string | null;
  mp_payment_id: string | null;
  payment_method: string;
  // Origen del pedido e ID externo (migración 024): 'web' | 'mercadolibre', etc.
  source?: string | null;
  external_id?: string | null;
  created_at: string;
  updated_at: string;
};

export async function getOrders(db: D1Database, options?: {
  limit?: number;
  offset?: number;
  status?: string;
}): Promise<Order[]> {
  let sql = "SELECT * FROM orders";
  const binds: any[] = [];
  const conditions: string[] = [];

  if (options?.status) {
    conditions.push("status = ?");
    binds.push(options.status);
  }

  if (conditions.length > 0) {
    sql += " WHERE " + conditions.join(" AND ");
  }

  sql += " ORDER BY created_at DESC";

  if (options?.limit) {
    sql += " LIMIT ?";
    binds.push(options.limit);
  }
  if (options?.offset) {
    sql += " OFFSET ?";
    binds.push(options.offset);
  }

  const { results } = await db.prepare(sql).bind(...binds).all<Order>();
  return results ?? [];
}

export async function getOrderById(db: D1Database, orderId: string): Promise<Order | null> {
  const result = await db.prepare(
    "SELECT * FROM orders WHERE id = ?",
  ).bind(orderId).first<Order>();
  return result ?? null;
}

export type OrderItem = {
  order_id: string;
  product_id: string;
  product_title: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
};

export async function getOrderItems(db: D1Database, orderId: string): Promise<OrderItem[]> {
  const { results } = await db.prepare(
    "SELECT * FROM order_items WHERE order_id = ?",
  ).bind(orderId).all<OrderItem>();
  return results ?? [];
}

export type Promotion = {
  id: string;
  name: string;
  type: 'percentage' | 'fixed';
  value: number;
  applies_to: 'all' | 'category' | 'product';
  target_id: string | null;
  start_date: string | null;
  end_date: string | null;
  is_active: number;
};

export async function getActivePromotions(db: D1Database): Promise<Promotion[]> {
  const { results } = await db.prepare(`
    SELECT * FROM promotions
    WHERE is_active = 1
    AND (start_date IS NULL OR start_date <= datetime('now'))
    AND (end_date IS NULL OR end_date >= datetime('now'))
  `).all<Promotion>();
  return results ?? [];
}

// ── Cached active promotions (evita query en cada página de producto) ────────
// Las promociones cambian con sync horario → cache 1 hora en edge.
export async function getCachedActivePromotions(db: D1Database): Promise<Promotion[]> {
  const cache = typeof caches !== 'undefined' ? caches.default : (globalThis as any).caches?.default;
  const cacheKey = '/__promotions/active';
  const ttlSeconds = 3600; // 1 hora

  if (cache) {
    try {
      const req = new Request(new URL(cacheKey, 'https://lanuscomputacion.com'));
      const hit = await cache.match(req);
      if (hit) return (await hit.json()) as Promotion[];
    } catch {
      // Cache unavailable → fallback to DB
    }
  }

  const value = await getActivePromotions(db);

  if (cache) {
    try {
      const req = new Request(new URL(cacheKey, 'https://lanuscomputacion.com'));
      await cache.put(
        req,
        new Response(JSON.stringify(value), {
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': `public, s-maxage=${ttlSeconds}, max-age=0`,
          },
        }),
      );
    } catch {
      // Cache put failed → return value anyway
    }
  }
  return value;
};

export function computePromoDiscount(
  promotions: Promotion[],
  productId: string,
  categoryId: string,
  price: number,
): { discount: number; promoPrice: number; promoName: string } | null {
  // Find matching promotions (most specific first: product > category > all)
  let bestMatch: Promotion | null = null;

  for (const promo of promotions) {
    if (promo.applies_to === 'product' && promo.target_id === productId) {
      bestMatch = promo;
      break;
    }
    if (promo.applies_to === 'category' && promo.target_id === categoryId) {
      if (!bestMatch || bestMatch.applies_to !== 'product') bestMatch = promo;
    }
    if (promo.applies_to === 'all') {
      if (!bestMatch) bestMatch = promo;
    }
  }

  if (!bestMatch) return null;

  let promoPrice: number;
  if (bestMatch.type === 'percentage') {
    promoPrice = Math.round(price * (1 - bestMatch.value / 100) * 100) / 100;
  } else {
    promoPrice = Math.max(0, price - bestMatch.value);
  }

  const discount = Math.round(((price - promoPrice) / price) * 100);

  return { discount, promoPrice, promoName: bestMatch.name };
}

// ─── Coupons ────────────────────────────────────────────────────────────────

export type Coupon = {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  min_purchase: number;
  max_uses: number | null;
  used_count: number;
  applies_to: 'all' | 'category' | 'product';
  target_id: string | null;
  start_date: string | null;
  end_date: string | null;
  is_active: number;
};

export async function validateCoupon(
  db: D1Database,
  code: string,
  cartTotal: number,
): Promise<{ valid: boolean; coupon?: Coupon; error?: string }> {
  const coupon = await db.prepare(
    "SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND is_active = 1"
  ).bind(code).first<Coupon>();

  if (!coupon) return { valid: false, error: 'Cupón no encontrado o inactivo' };

  if (coupon.start_date && new Date(coupon.start_date) > new Date()) {
    return { valid: false, error: 'El cupón aún no está vigente' };
  }
  if (coupon.end_date && new Date(coupon.end_date) < new Date()) {
    return { valid: false, error: 'El cupón expiró' };
  }
  if (coupon.max_uses && coupon.used_count >= coupon.max_uses) {
    return { valid: false, error: 'El cupón alcanzó el máximo de usos' };
  }
  if (cartTotal < coupon.min_purchase) {
    return { valid: false, error: `Compra mínima: $${coupon.min_purchase.toLocaleString('es-AR')}` };
  }

  return { valid: true, coupon };
}

export function applyCouponDiscount(
  coupon: Coupon,
  productId: string,
  categoryId: string,
  price: number,
): { discounted: boolean; finalPrice: number } {
  if (coupon.applies_to === 'product' && coupon.target_id !== productId) {
    return { discounted: false, finalPrice: price };
  }
  if (coupon.applies_to === 'category' && coupon.target_id !== categoryId) {
    return { discounted: false, finalPrice: price };
  }

  let finalPrice: number;
  if (coupon.type === 'percentage') {
    finalPrice = Math.round(price * (1 - coupon.value / 100) * 100) / 100;
  } else {
    finalPrice = Math.max(0, price - coupon.value);
  }

  return { discounted: true, finalPrice };
}

export async function incrementCouponUsage(db: D1Database, couponId: string): Promise<void> {
  await db.prepare("UPDATE coupons SET used_count = used_count + 1 WHERE id = ?").bind(couponId).run();
}

export async function getAllCoupons(db: D1Database): Promise<Coupon[]> {
  const { results } = await db.prepare("SELECT * FROM coupons ORDER BY created_at DESC").all<Coupon>();
  return results ?? [];
}

export async function getCouponById(db: D1Database, id: string): Promise<Coupon | null> {
  return await db.prepare("SELECT * FROM coupons WHERE id = ?").bind(id).first<Coupon>() ?? null;
}

export async function upsertCoupon(db: D1Database, coupon: {
  id: string; code: string; type: string; value: number;
  min_purchase?: number; max_uses?: number | null;
  applies_to?: string; target_id?: string | null;
  start_date?: string | null; end_date?: string | null;
  is_active?: number;
}): Promise<void> {
  await db.prepare(`
    INSERT INTO coupons (id, code, type, value, min_purchase, max_uses, applies_to, target_id, start_date, end_date, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      code=excluded.code, type=excluded.type, value=excluded.value,
      min_purchase=excluded.min_purchase, max_uses=excluded.max_uses,
      applies_to=excluded.applies_to, target_id=excluded.target_id,
      start_date=excluded.start_date, end_date=excluded.end_date, is_active=excluded.is_active
  `).bind(
    coupon.id, coupon.code, coupon.type, coupon.value,
    coupon.min_purchase ?? 0, coupon.max_uses ?? null,
    coupon.applies_to ?? 'all', coupon.target_id ?? null,
    coupon.start_date ?? null, coupon.end_date ?? null,
    coupon.is_active ?? 1,
  ).run();
}

export async function deleteCoupon(db: D1Database, id: string): Promise<void> {
  await db.prepare("DELETE FROM coupons WHERE id = ?").bind(id).run();
}

// ─── B2B Rules ──────────────────────────────────────────────────────────────

export type B2bRule = {
  id: string;
  category_name: string;
  discount_pct: number;
  min_quantity: number;
  is_active: number;
};

export async function getB2bRules(db: D1Database): Promise<B2bRule[]> {
  const { results } = await db.prepare("SELECT * FROM b2b_rules ORDER BY category_name").all<B2bRule>();
  return results ?? [];
}

export async function getActiveB2bRules(db: D1Database): Promise<B2bRule[]> {
  const { results } = await db.prepare("SELECT * FROM b2b_rules WHERE is_active = 1 ORDER BY category_name").all<B2bRule>();
  return results ?? [];
}

// ── Cached active B2B rules (evita query en cada ProductGrid) ────────────────
// Las reglas B2B cambian raramente → cache 1 hora en edge.
export async function getCachedActiveB2bRules(db: D1Database): Promise<B2bRule[]> {
  const cache = typeof caches !== 'undefined' ? caches.default : (globalThis as any).caches?.default;
  const cacheKey = '/__b2b/rules/active';
  const ttlSeconds = 3600; // 1 hora

  if (cache) {
    try {
      const req = new Request(new URL(cacheKey, 'https://lanuscomputacion.com'));
      const hit = await cache.match(req);
      if (hit) return (await hit.json()) as B2bRule[];
    } catch {
      // Cache unavailable → fallback to DB
    }
  }

  const value = await getActiveB2bRules(db);

  if (cache) {
    try {
      const req = new Request(new URL(cacheKey, 'https://lanuscomputacion.com'));
      await cache.put(
        req,
        new Response(JSON.stringify(value), {
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': `public, s-maxage=${ttlSeconds}, max-age=0`,
          },
        }),
      );
    } catch {
      // Cache put failed → return value anyway
    }
  }
  return value;
};

export async function getB2bRuleForCategory(db: D1Database, categoryName: string): Promise<B2bRule> {
  const match = await db.prepare(
    "SELECT * FROM b2b_rules WHERE is_active = 1 AND LOWER(category_name) = LOWER(?)"
  ).bind(categoryName).first<B2bRule>();

  if (match) return match;

  const fallback = await db.prepare(
    "SELECT * FROM b2b_rules WHERE is_active = 1 AND category_name = 'Default'"
  ).first<B2bRule>();

  return fallback ?? { id: 'b2b_default', category_name: 'Default', discount_pct: 0.10, min_quantity: 6, is_active: 1 };
}

export async function upsertB2bRule(db: D1Database, rule: {
  id: string; category_name: string; discount_pct: number;
  min_quantity: number; is_active?: number;
}): Promise<void> {
  await db.prepare(`
    INSERT INTO b2b_rules (id, category_name, discount_pct, min_quantity, is_active)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      category_name=excluded.category_name, discount_pct=excluded.discount_pct,
      min_quantity=excluded.min_quantity, is_active=excluded.is_active
  `).bind(rule.id, rule.category_name, rule.discount_pct, rule.min_quantity, rule.is_active ?? 1).run();
}

export async function deleteB2bRule(db: D1Database, id: string): Promise<void> {
  await db.prepare("DELETE FROM b2b_rules WHERE id = ?").bind(id).run();
}

// ─── Store Config ───────────────────────────────────────────────────────────

export type StoreConfig = {
  installment_count: number;
  installment_has_interest: boolean;
  bank_transfer_discount_pct: number;
};

export async function getStoreConfig(db: D1Database): Promise<StoreConfig> {
  const { results } = await db.prepare("SELECT key, value FROM store_config").all<{ key: string; value: string }>();
  const map = Object.fromEntries(results.map(r => [r.key, r.value]));
  return {
    installment_count: Number(map.installment_count) || 12,
    installment_has_interest: map.installment_has_interest === 'true',
    bank_transfer_discount_pct: Number(map.bank_transfer_discount_pct) || 10,
  };
}

export async function setStoreConfig(db: D1Database, key: string, value: string): Promise<void> {
  await db.prepare(`
    INSERT INTO store_config (key, value, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at
  `).bind(key, value).run();
}

// ─── NFC Cards ────────────────────────────────────────────────────────────────

export type NfcCard = {
  id: string;
  card_number: number;
  slug: string;
  title: string;
  description: string | null;
  target_url: string;
  target_type: 'page' | 'product' | 'category' | 'contact' | 'custom';
  target_id: string | null;
  background_color: string;
  text_color: string;
  icon: string | null;
  is_active: number;
  scan_count: number;
  last_scanned_at: string | null;
  created_at: string;
  updated_at: string;
};

export type NfcScan = {
  id: number;
  card_id: string;
  scanned_at: string;
  ip_hash: string | null;
  user_agent: string | null;
  referrer: string | null;
};

export async function getAllNfcCards(db: D1Database): Promise<NfcCard[]> {
  const { results } = await db.prepare(
    `SELECT * FROM nfc_cards ORDER BY card_number`
  ).all<NfcCard>();
  return results ?? [];
}

export async function getActiveNfcCards(db: D1Database): Promise<NfcCard[]> {
  const { results } = await db.prepare(
    `SELECT * FROM nfc_cards WHERE is_active = 1 ORDER BY card_number`
  ).all<NfcCard>();
  return results ?? [];
}

export async function getNfcCardBySlug(db: D1Database, slug: string): Promise<NfcCard | null> {
  const result = await db.prepare(
    `SELECT * FROM nfc_cards WHERE slug = ?`
  ).bind(slug).first<NfcCard>();
  return result ?? null;
}

export async function getNfcCardById(db: D1Database, id: string): Promise<NfcCard | null> {
  const result = await db.prepare(
    `SELECT * FROM nfc_cards WHERE id = ?`
  ).bind(id).first<NfcCard>();
  return result ?? null;
}

export async function getNfcCardByNumber(db: D1Database, cardNumber: number): Promise<NfcCard | null> {
  const result = await db.prepare(
    `SELECT * FROM nfc_cards WHERE card_number = ?`
  ).bind(cardNumber).first<NfcCard>();
  return result ?? null;
}

export async function upsertNfcCard(db: D1Database, card: {
  id: string;
  card_number: number;
  slug: string;
  title: string;
  description?: string | null;
  target_url: string;
  target_type: string;
  target_id?: string | null;
  background_color?: string;
  text_color?: string;
  icon?: string | null;
  is_active?: number;
}): Promise<void> {
  await db.prepare(`
    INSERT INTO nfc_cards (id, card_number, slug, title, description, target_url, target_type, target_id, background_color, text_color, icon, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      card_number=excluded.card_number, slug=excluded.slug, title=excluded.title,
      description=excluded.description, target_url=excluded.target_url, target_type=excluded.target_type,
      target_id=excluded.target_id, background_color=excluded.background_color, text_color=excluded.text_color,
      icon=excluded.icon, is_active=excluded.is_active, updated_at=datetime('now')
  `).bind(
    card.id, card.card_number, card.slug, card.title,
    card.description ?? null, card.target_url, card.target_type,
    card.target_id ?? null, card.background_color ?? '#1a1a2e',
    card.text_color ?? '#ffffff', card.icon ?? null, card.is_active ?? 1
  ).run();
}

export async function deleteNfcCard(db: D1Database, id: string): Promise<void> {
  await db.prepare("DELETE FROM nfc_cards WHERE id = ?").bind(id).run();
}

export async function incrementNfcScanCount(db: D1Database, cardId: string, ipHash?: string, userAgent?: string, referrer?: string): Promise<void> {
  await db.prepare(`
    UPDATE nfc_cards SET scan_count = scan_count + 1, last_scanned_at = datetime('now') WHERE id = ?
  `).bind(cardId).run();

  await db.prepare(`
    INSERT INTO nfc_scans (card_id, ip_hash, user_agent, referrer)
    VALUES (?, ?, ?, ?)
  `).bind(cardId, ipHash ?? null, userAgent ?? null, referrer ?? null).run();
}

export async function getNfcScanStats(db: D1Database, days = 30): Promise<{ total_scans: number; scans_by_card: { card_id: string; count: number }[] }> {
  const total = await db.prepare(`
    SELECT COUNT(*) as count FROM nfc_scans WHERE scanned_at >= datetime('now', ?)
  `).bind(`-${days} days`).first<{ count: number }>();

  const byCard = await db.prepare(`
    SELECT card_id, COUNT(*) as count FROM nfc_scans
    WHERE scanned_at >= datetime('now', ?)
    GROUP BY card_id ORDER BY count DESC
  `).bind(`-${days} days`).all<{ card_id: string; count: number }>();

  return {
    total_scans: total?.count ?? 0,
    scans_by_card: byCard?.results ?? []
  };
}

// ─── Messaging System ────────────────────────────────────────────────────────

export type MessagingChannel = {
  id: string;
  name: string;
  icon: string | null;
  is_active: number;
  config: string;
  display_order: number;
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: number;
  channel_id: string;
  direction: 'inbound' | 'outbound';
  contact_id: number | null;
  subject: string | null;
  content: string;
  status: 'pending' | 'sent' | 'delivered' | 'read' | 'failed';
  sent_at: string | null;
  delivered_at: string | null;
  read_at: string | null;
  created_at: string;
};

export type Contact = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  telegram: string | null;
  messenger_id: string | null;
  tags: string | null;
  notes: string | null;
  is_subscribed: number;
  created_at: string;
  updated_at: string;
};

export type MessageTemplate = {
  id: string;
  name: string;
  channel_id: string;
  subject: string | null;
  content: string;
  variables: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
};

export async function getAllMessagingChannels(db: D1Database): Promise<MessagingChannel[]> {
  const { results } = await db.prepare(
    `SELECT * FROM messaging_channels ORDER BY display_order`
  ).all<MessagingChannel>();
  return results ?? [];
}

export async function getActiveMessagingChannels(db: D1Database): Promise<MessagingChannel[]> {
  const { results } = await db.prepare(
    `SELECT * FROM messaging_channels WHERE is_active = 1 ORDER BY display_order`
  ).all<MessagingChannel>();
  return results ?? [];
}

const toDbText = (v: unknown, fallback: string | null = null): string | null => {
  if (v === undefined || v === null) return fallback;
  return typeof v === 'string' ? v : JSON.stringify(v);
};

export async function upsertMessagingChannel(db: D1Database, channel: {
  id: string;
  name: string;
  icon?: string | null;
  is_active?: number;
  config?: string;
  display_order?: number;
}): Promise<void> {
  await db.prepare(`
    INSERT INTO messaging_channels (id, name, icon, is_active, config, display_order)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name=excluded.name, icon=excluded.icon, is_active=excluded.is_active,
      config=excluded.config, display_order=excluded.display_order, updated_at=datetime('now')
  `).bind(
    channel.id, channel.name, channel.icon ?? null, channel.is_active ?? 1,
    toDbText(channel.config, '{}'), channel.display_order ?? 0
  ).run();
}

export async function deleteMessagingChannel(db: D1Database, id: string): Promise<void> {
  await db.prepare("DELETE FROM messaging_channels WHERE id = ?").bind(id).run();
}

export async function getContacts(db: D1Database, options?: { limit?: number; offset?: number; search?: string }): Promise<Contact[]> {
  let sql = "SELECT * FROM contacts WHERE 1=1";
  const binds: any[] = [];

  if (options?.search) {
    sql += " AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)";
    const term = `%${options.search}%`;
    binds.push(term, term, term);
  }

  sql += " ORDER BY created_at DESC";

  if (options?.limit) {
    sql += " LIMIT ?";
    binds.push(options.limit);
  }
  if (options?.offset) {
    sql += " OFFSET ?";
    binds.push(options.offset);
  }

  const { results } = await db.prepare(sql).bind(...binds).all<Contact>();
  return results ?? [];
}

export async function getContactById(db: D1Database, id: number): Promise<Contact | null> {
  const result = await db.prepare("SELECT * FROM contacts WHERE id = ?").bind(id).first<Contact>();
  return result ?? null;
}

export async function upsertContact(db: D1Database, contact: {
  id?: number;
  name: string;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  telegram?: string | null;
  messenger_id?: string | null;
  tags?: string | null;
  notes?: string | null;
  is_subscribed?: number;
}): Promise<number> {
  if (contact.id) {
    await db.prepare(`
      UPDATE contacts SET name=?, email=?, phone=?, whatsapp=?, telegram=?, messenger_id=?, tags=?, notes=?, is_subscribed=?, updated_at=datetime('now')
      WHERE id=?
    `).bind(
      contact.name, contact.email ?? null, contact.phone ?? null,
      contact.whatsapp ?? null, contact.telegram ?? null, contact.messenger_id ?? null,
      toDbText(contact.tags), contact.notes ?? null, contact.is_subscribed ?? 1, contact.id
    ).run();
    return contact.id;
  } else {
    const result = await db.prepare(`
      INSERT INTO contacts (name, email, phone, whatsapp, telegram, messenger_id, tags, notes, is_subscribed)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      contact.name, contact.email ?? null, contact.phone ?? null,
      contact.whatsapp ?? null, contact.telegram ?? null, contact.messenger_id ?? null,
      toDbText(contact.tags), contact.notes ?? null, contact.is_subscribed ?? 1
    ).run();
    return result.meta.last_row_id;
  }
}

export async function deleteContact(db: D1Database, id: number): Promise<void> {
  await db.prepare("DELETE FROM contacts WHERE id = ?").bind(id).run();
}

export async function getMessageTemplates(db: D1Database): Promise<MessageTemplate[]> {
  const { results } = await db.prepare("SELECT * FROM message_templates ORDER BY created_at DESC").all<MessageTemplate>();
  return results ?? [];
}

export async function upsertMessageTemplate(db: D1Database, template: {
  id: string;
  name: string;
  channel_id: string;
  subject?: string | null;
  content: string;
  variables?: string | null;
  is_active?: number;
}): Promise<void> {
  await db.prepare(`
    INSERT INTO message_templates (id, name, channel_id, subject, content, variables, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name=excluded.name, channel_id=excluded.channel_id, subject=excluded.subject,
      content=excluded.content, variables=excluded.variables, is_active=excluded.is_active, updated_at=datetime('now')
  `).bind(
    template.id, template.name, template.channel_id, template.subject ?? null,
    template.content, toDbText(template.variables), template.is_active ?? 1
  ).run();
}

export async function deleteMessageTemplate(db: D1Database, id: string): Promise<void> {
  await db.prepare("DELETE FROM message_templates WHERE id = ?").bind(id).run();
}

export async function logMessage(db: D1Database, message: {
  channel_id: string;
  direction: 'inbound' | 'outbound';
  contact_id?: number | null;
  subject?: string | null;
  content: string;
  status?: string;
}): Promise<number> {
  const result = await db.prepare(`
    INSERT INTO messages (channel_id, direction, contact_id, subject, content, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(
    message.channel_id, message.direction, message.contact_id ?? null,
    message.subject ?? null, message.content, message.status ?? 'pending'
  ).run();
  return result.meta.last_row_id;
}

export async function updateMessageStatus(db: D1Database, id: number, status: string, timestampField?: string): Promise<void> {
  let sql = "UPDATE messages SET status = ?";
  const binds: any[] = [status];
  if (timestampField) {
    sql += `, ${timestampField} = datetime('now')`;
  }
  sql += " WHERE id = ?";
  binds.push(id);
  await db.prepare(sql).bind(...binds).run();
}

// ─── Mercado Libre Events ─────────────────────────────────────────────────────

// Registra un evento de la integración Mercado Libre en meli_events (migración
// 023). Nunca lanza: los eventos son best-effort y no deben cortar el flujo
// principal (webhooks, sincronizaciones, OAuth).
export async function logMeliEvent(
  db: D1Database,
  e: {
    eventType: string;
    entity?: string;
    entityId?: string | number;
    status?: string;
    message?: string;
    payload?: unknown;
  },
): Promise<void> {
  try {
    let payload: string | null = null;
    if (e.payload !== undefined && e.payload !== null) {
      payload = typeof e.payload === "string" ? e.payload : JSON.stringify(e.payload);
    }

    await db.prepare(`
      INSERT INTO meli_events (event_type, entity, entity_id, status, message, payload)
      VALUES (?, ?, ?, ?, ?, ?)
    `).bind(
      e.eventType,
      e.entity ?? null,
      e.entityId === undefined || e.entityId === null ? null : String(e.entityId),
      e.status ?? "ok",
      e.message ?? null,
      payload,
    ).run();
  } catch (err) {
    console.error("logMeliEvent failed:", err);
  }
}

// ── Cached best sellers para home page (evita queries pesadas en index) ───────
// Los "más vendidos" cambian con sync horario → cache 1 hora en edge.
export async function getCachedBestSellers(db: D1Database): Promise<any[]> {
  const cache = typeof caches !== 'undefined' ? caches.default : (globalThis as any).caches?.default;
  const cacheKey = '/__bestsellers/home';
  const ttlSeconds = 3600; // 1 hora

  if (cache) {
    try {
      const req = new Request(new URL(cacheKey, 'https://lanuscomputacion.com'));
      const hit = await cache.match(req);
      if (hit) return (await hit.json()) as any[];
    } catch {
      // Cache unavailable → fallback to DB
    }
  }

  // Replica la lógica de index.astro
  const toCard = (p: any) => ({
    id: p.id,
    title: p.title,
    price: p.price,
    image: p.thumbnail,
    slug: p.slug,
    categoryName: p.category_name,
    freeShipping: p.free_shipping === 1,
    dollarRate: p.dollar_rate,
    ivaPct: p.iva_pct,
    internalTaxPct: p.internal_tax_pct,
    availableQty: p.available_qty,
  });

  const groups: { where: string }[] = [
    { where: "category_name = 'Seguridad'" },
    { where: "title LIKE '%Monitor%'" },
    { where: "title LIKE '%Notebook%'" },
    { where: "title LIKE '%Router%'" },
  ];
  const selected = new Map<string, any>();

  for (const g of groups) {
    const { results } = await db.prepare(`
      SELECT id, title, price, thumbnail, slug, category_name, available_qty,
             dollar_rate, free_shipping, iva_pct, internal_tax_pct, sold_qty
      FROM products
      WHERE status = 'published' AND available_qty > 0 AND price > 0
        AND (${g.where})
      ORDER BY sold_qty DESC, created_at DESC
      LIMIT 5
    `).all();
    for (const p of results || []) selected.set(String(p.id), p);
  }
  if (selected.size < 20) {
    const { results } = await db.prepare(`
      SELECT id, title, price, thumbnail, slug, category_name, available_qty,
             dollar_rate, free_shipping, iva_pct, internal_tax_pct, sold_qty
      FROM products
      WHERE status = 'published' AND available_qty > 0 AND price > 0
      ORDER BY sold_qty DESC, created_at DESC
      LIMIT 60
    `).all();
    for (const p of results || []) {
      if (selected.size >= 20) break;
      if (!selected.has(String(p.id))) selected.set(String(p.id), p);
    }
  }

  const value = [...selected.values()].map(toCard);

  if (cache) {
    try {
      const req = new Request(new URL(cacheKey, 'https://lanuscomputacion.com'));
      await cache.put(
        req,
        new Response(JSON.stringify(value), {
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': `public, s-maxage=${3600}, max-age=0`,
          },
        }),
      );
    } catch {
      // Cache put failed → return value anyway
    }
  }
  return value;
}
