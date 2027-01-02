/**
 * Utilidades de categorías compartidas por el catálogo y los breadcrumbs.
 *
 * Los productos nuevos guardan en `products.subcategory_name` el ID de la
 * subcategoría (ej. `sub_computacion_almacenamiento`), pero los más viejos
 * conservan valores legacy (slug, nombre o subcategoría cruda de ELIT).
 * Estas funciones resuelven ambos formatos para que el breadcrumb apunte
 * siempre a una página de categoría válida y los listados no queden vacíos.
 */

export interface CategoryLike {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  level: number;
}

/** Normaliza texto para comparar sin mayúsculas ni acentos. */
export function normalizeCategoryText(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

/**
 * Alias legacy de `products.subcategory_name` por slug de subcategoría.
 * Se aplican SOLO dentro de la categoría padre para no cruzar ramas
 * (por ejemplo "tablets" existe en Computación y en Celulares).
 */
export const LEGACY_SUBCATEGORY_ALIASES: Record<string, string[]> = {
  // Computación
  'almacenamiento': ['almacenamiento', 'Discos Externos SSD', 'Discos Internos SSD'],
  'cables': ['cables', 'Adaptadores', 'Extensores'],
  'componentes-pc': ['componentes', 'Motherboards', 'Gabinetes', 'Placas de Video', 'Fuentes', 'Coolers'],
  'conectividad-redes': ['conectividad'],
  'fuentes-estabilizadores': ['energia', 'Ups', 'Estabilizadores'],
  'impresion': ['impresion', 'Toners', 'Cartuchos de Tiinta', 'Cartuchos de Tinta', 'Botellas de Tinta'],
  'memorias': ['memorias', 'Memorias Flash', 'Memorias PC', 'Memorias Notebook', 'Pen Drives'],
  'monitores-accesorios': ['monitores', 'Monitores', 'Soportes Monitor', 'Soportes de Monitores'],
  'pc': ['pc', 'Notebooks', 'Notebooks y Accesorios', 'Mini PC'],
  'perifericos': ['Mouses', 'Teclados', 'Mouse Pads', 'Punteros'],
  'tablets-accesorios': ['tablets', 'Varios', 'Lampara', 'Mochilas', 'Candados', 'Trituradora', 'Bases Notebook', 'Kit'],
  // Celulares
  'accesorios-celulares': ['accesorios', 'tablets', 'Fundas', 'Protectores', 'Baterias', 'Cargadores Portatiles'],
  // Cámaras
  'camaras-digitales': ['digitales', 'Cámaras Web', 'Camaras Web', 'Camaras IP', 'Camaras WiFi'],
  // Consolas
  'video-juegos': ['videojuegos', 'Joysticks', 'Volantes', 'Consolas'],
  // Electrónica
  'audio': ['audio', 'Parlantes', 'Auriculares', 'Microfonos'],
  'televisores': ['televisores', 'Escaner', 'Proyectores'],
};

/**
 * Valores de `products.subcategory_name` que pertenecen a una subcategoría:
 * ID nuevo, slug, nombre y alias legacy.
 */
export function getSubcategoryFilterValues(category: CategoryLike): string[] {
  const aliases = LEGACY_SUBCATEGORY_ALIASES[category.slug] ?? [];
  const seen = new Set<string>();
  const values: string[] = [];
  for (const value of [category.id, category.slug, category.name, ...aliases]) {
    const text = String(value ?? '').trim();
    if (text && !seen.has(text)) {
      seen.add(text);
      values.push(text);
    }
  }
  return values;
}

export interface ResolvedProductCategories {
  parent: CategoryLike | null;
  child: CategoryLike | null;
}

/**
 * Resuelve la categoría padre y la subcategoría de un producto usando la lista
 * completa de categorías. Devuelve null en las que no se puedan resolver para
 * no generar links a URLs inexistentes.
 */
export function resolveProductCategories(
  categories: CategoryLike[],
  product: { category_id?: string | null; subcategory_name?: string | null },
): ResolvedProductCategories {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const bySlug = new Map(categories.map((c) => [c.slug, c]));

  let parent: CategoryLike | null = null;
  let child: CategoryLike | null = null;

  const categoryId = String(product.category_id ?? '').trim();
  const rawCategory = categoryId ? byId.get(categoryId) : undefined;

  if (rawCategory) {
    if (rawCategory.level === 0) {
      parent = rawCategory;
    } else {
      child = rawCategory;
      parent = rawCategory.parent_id ? byId.get(rawCategory.parent_id) ?? null : null;
    }
  } else if (categoryId) {
    // Algunas filas viejas guardan el slug de una subcategoría en category_id.
    const asSlug = bySlug.get(categoryId);
    if (asSlug) {
      child = asSlug;
      parent = asSlug.parent_id ? byId.get(asSlug.parent_id) ?? null : null;
    }
  }

  const subRaw = String(product.subcategory_name ?? '').trim();
  if (!child && subRaw) {
    const subNorm = normalizeCategoryText(subRaw);
    const pool = parent
      ? categories.filter((c) => c.parent_id === parent!.id)
      : categories.filter((c) => c.level === 1);

    const match = pool.find((c) => {
      if (c.id === subRaw) return true;
      if (normalizeCategoryText(c.slug) === subNorm) return true;
      if (normalizeCategoryText(c.name) === subNorm) return true;
      if (!parent) return false;
      return (LEGACY_SUBCATEGORY_ALIASES[c.slug] ?? []).some(
        (alias) => normalizeCategoryText(alias) === subNorm,
      );
    });

    if (match) {
      child = match;
      if (!parent && match.parent_id) {
        parent = byId.get(match.parent_id) ?? null;
      }
    }
  }

  return { parent, child };
}
