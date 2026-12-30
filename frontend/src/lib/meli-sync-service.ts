import { MeliClient } from './meli';
import { mapProductToMeli, usableImage, isValidEan, type MeliItem, type MeliItemAttribute } from './meli-mapper';
import { logMeliEvent, type Product } from './d1';

// ─── Categorías Mercado Libre ────────────────────────────────────────────────
// Mapa estático taxonomía D1 → categoría MLA. Todos los IDs fueron verificados
// contra GET https://api.mercadolibre.com/categories/MLA… (23/10/2026):
// son hojas reales con listing_allowed = true (ML solo publica en hojas).
// Los buckets mixtos (ej. impresión = impresoras + insumos) apuntan a la hoja
// "Otros" de su rama en lugar de adivinar una categoría concreta.
// Prioridad en resolveMeliCategoryId: ml_category_id del producto (override
// manual) → subcategory_name (más específico) → category_id.

// subcategory_name de la taxonomía ELIT (workers/sync-elit/category_mapping.ts)
const SUBCATEGORY_MELI: Record<string, string> = {
  // Celulares
  sub_celulares_smartphones: 'MLA1055', // Celulares y Smartphones
  sub_celulares_accesorios: 'MLA3529', // Otros · Accesorios para Celulares
  sub_celulares_repuestos: 'MLA5549', // Otros Repuestos · Repuestos de Celulares
  // Cámaras (en ELIT son cámaras de seguridad / webcams, no fotográficas)
  sub_camaras_digitales: 'MLA5959', // Cámaras de Seguridad
  sub_camaras_accesorios: 'MLA3357', // Otros · Accesorios para Cámaras
  sub_camaras_filmadoras: 'MLA392132', // Filmadoras y Cámaras de Acción
  // Consolas
  sub_consolas_videojuegos: 'MLA373840', // Videojuegos
  sub_consolas_playstation: 'MLA438566', // Consolas
  sub_consolas_nintendo: 'MLA438566', // Consolas
  // Computación
  sub_computacion_pc: 'MLA1652', // Notebooks (dominante en el bucket PC)
  sub_computacion_componentes: 'MLA83769', // Otros · Componentes de PC
  sub_computacion_impresion: 'MLA3570', // Otros · Impresión
  sub_computacion_conectividad: 'MLA1710', // Otros · Conectividad y Redes
  sub_computacion_monitores: 'MLA14407', // Monitores
  sub_computacion_almacenamiento: 'MLA430604', // Otros · Discos y Accesorios
  sub_computacion_cables: 'MLA430919', // Otros · Cables y Hubs USB
  sub_computacion_energia: 'MLA1722', // Otros · Estabilizadores y UPS
  // Electrónica
  sub_electronica_audio: 'MLA409811', // Otros · Audio
  sub_electronica_accesorios_audio: 'MLA3698', // Otros · Accesorios para Audio y Video
  sub_electronica_componentes: 'MLA12812', // Otros · Componentes Electrónicos
  sub_electronica_drones: 'MLA410298', // Drones
  sub_electronica_audio_vehiculos: 'MLA3387', // Otros · Audio para Vehículos
  sub_electronica_televisores: 'MLA1002', // Televisores
  // Sin equivalencia confiable (se resuelve por category_id):
  // sub_computacion_tablets (bucket ELIT mezcla tablets con teclados/mochilas) y
  // sub_computacion_memorias (mezcla memorias RAM con pendrives/flash).

  // Subcategorías crudas de ELIT (sin prefijo `sub_computacion_`/etc.): la misma
  // data llegó con y sin prefijo según el lote de sincronización. Mapean a los
  // mismos IDs MLA ya verificados de las claves con prefijo.
  componentes: 'MLA83769', // Otros · Componentes de PC
  impresion: 'MLA3570', // Otros · Impresión
  almacenamiento: 'MLA430604', // Otros · Discos y Accesorios
  audio: 'MLA409811', // Otros · Audio
  cables: 'MLA430919', // Otros · Cables y Hubs USB
  pc: 'MLA1652', // Notebooks
  energia: 'MLA1722', // Otros · Estabilizadores y UPS
  conectividad: 'MLA1710', // Otros · Conectividad y Redes
  televisores: 'MLA1002', // Televisores
  digitales: 'MLA5959', // Cámaras de Seguridad
  tablets: 'MLA82085', // Tablets
  videojuegos: 'MLA373840', // Videojuegos
  accesorios: 'MLA3529', // Otros · Accesorios para Celulares
  Joysticks: 'MLA438759', // Otros · Consolas y Videojuegos
  Volantes: 'MLA438759', // Otros · Consolas y Videojuegos
};

// category_id de products: taxonomía de la tienda (cat_*) + slugs que genera el
// scraper de ML a partir de las URLs (backend/scraper/ml/normalizer.py)
const CATEGORY_MELI: Record<string, string> = {
  // Taxonomía propia (ELIT / seed)
  cat_celulares: 'MLA1055', // Celulares y Smartphones
  cat_camaras: 'MLA5959', // Cámaras de Seguridad
  cat_consolas: 'MLA438566', // Consolas
  cat_computacion: 'MLA1912', // Otros · Computación
  cat_electronica: 'MLA1070', // Otros · Electrónica, Audio y Video
  // Slugs del scraper de ML
  'celulares-telefonos': 'MLA1055', // Celulares y Smartphones
  'celulares-smartphones': 'MLA1055', // Celulares y Smartphones
  'accesorios-celulares': 'MLA3529', // Otros · Accesorios para Celulares
  'repuestos-celulares': 'MLA5549', // Otros Repuestos · Repuestos de Celulares
  'camaras-digitales': 'MLA1042', // Cámaras Digitales (fotográficas)
  'camaras-accesorios': 'MLA3357', // Otros · Accesorios para Cámaras
  'accesorios-camaras': 'MLA3357', // Otros · Accesorios para Cámaras
  'camaras-accion': 'MLA392132', // Filmadoras y Cámaras de Acción
  'consolas-videojuegos': 'MLA438566', // Consolas
  'videojuegos': 'MLA373840', // Videojuegos
  'accesorios-consolas': 'MLA438759', // Otros · Consolas y Videojuegos
  'computacion': 'MLA1912', // Otros · Computación
  'componentes-pc': 'MLA83769', // Otros · Componentes de PC
  'impresion': 'MLA3570', // Otros · Impresión
  'tablets': 'MLA82085', // Tablets
  'pc-escritorio': 'MLA1649', // PC
  'conectividad-redes': 'MLA1710', // Otros · Conectividad y Redes
  'monitores-accesorios': 'MLA14407', // Monitores
  'electronica-audio-video': 'MLA1070', // Otros · Electrónica, Audio y Video
  'audio': 'MLA409811', // Otros · Audio
  'accesorios-audio-video': 'MLA3698', // Otros · Accesorios para Audio y Video
  'componentes-electronicos': 'MLA12812', // Otros · Componentes Electrónicos
  'drones-accesorios': 'MLA410298', // Drones
  'televisores': 'MLA1002', // Televisores
  'audio-vehiculos': 'MLA3387', // Otros · Audio para Vehículos
  // 'uncategorized' y cualquier otro slug sin mapear → null (producto salteado)
};

const MLA_ID_RE = /^MLA\d+$/;

// Resuelve la categoría MLA para un producto. null = sin categoría utilizable:
// el caller debe saltear el producto (no se publica con una categoría inventada).
export function resolveMeliCategoryId(product: Product): string | null {
  const override = product.ml_category_id?.trim();
  if (override) return override;

  const subcategory = product.subcategory_name?.trim();
  if (subcategory && MLA_ID_RE.test(subcategory)) return subcategory;
  if (subcategory && SUBCATEGORY_MELI[subcategory]) return SUBCATEGORY_MELI[subcategory];

  const category = product.category_id?.trim();
  if (!category) return null;
  if (MLA_ID_RE.test(category)) return category;

  return CATEGORY_MELI[category] ?? null;
}

export type SyncAction = 'created' | 'updated' | 'skipped' | 'error';

// Definición de atributo de categoría según GET /categories/{id}/attributes.
interface MeliAttrDef {
  id: string;
  name?: string;
  value_type?: string;
  values?: { id: string; name: string }[];
  tags?: { required?: boolean; catalog_required?: boolean };
}

export interface SyncProductResult {
  success: boolean;
  action: SyncAction;
  mlItemId?: string;
  message?: string;
}

export class MeliSyncService {
  private client: MeliClient;

  constructor(client: MeliClient) {
    this.client = client;
  }

  // Crea el ítem en ML (con fallback de listing_type) y, si la config pide
  // publicaciones pausadas, lo deja en status=paused. Un fallo al pausar NO
  // debe descartar el ítem creado (evita duplicados en la corrida siguiente).
  private async createItem(payload: MeliItem, pauseNew: boolean): Promise<{ item: { id: string }; paused: boolean }> {
    let item: { id: string };
    try {
      item = await this.client.request<{ id: string }>('/items', 'POST', payload);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (/173|listing_type/i.test(msg) && !/requiresPictures/i.test(msg)) {
        item = await this.client.request<{ id: string }>('/items', 'POST', { ...payload, listing_type_id: 'gold_pro' });
      } else {
        throw e;
      }
    }
    let paused = false;
    if (pauseNew) {
      try {
        await this.client.request(`/items/${item.id}`, 'PUT', { status: 'paused' });
        paused = true;
      } catch (e) {
        console.error(`[meli] ítem ${item.id} creado pero no pausado:`, e);
      }
    }
    return { item, paused };
  }

  // Versión sin escrituras D1: devuelve el resultado y el payload del evento
  // para que syncAllProducts los escriba en un solo batch (ahorra subrequests:
  // el plan free limita 50 subrequests por invocación del Worker).
  async syncProductDry(
    product: Product,
    meliCategoryId: string | null,
    pauseNew = false,
  ): Promise<SyncProductResult & { eventPayload?: unknown }> {
    const categoryId = meliCategoryId ?? resolveMeliCategoryId(product);

    if (!categoryId) {
      return { success: true, action: 'skipped', message: 'missing_category', eventPayload: { title: product.title, category_id: product.category_id, subcategory_name: product.subcategory_name } };
    }
    if (!product.price || product.price <= 0) {
      return { success: true, action: 'skipped', message: 'invalid_price', eventPayload: { title: product.title, price: product.price } };
    }
    if ((product.title ?? '').trim().length < 3) {
      return { success: true, action: 'skipped', message: 'invalid_title', eventPayload: { title: product.title } };
    }
    // ML exige al menos una imagen para CUALQUIER listing_type (cause 173
    // requiresPictures): sin imagen utilizable (thumbnail o images[]) el ítem
    // es imposible de publicar → estacionar, no reintentar.
    if (!usableImage(product)) {
      return { success: true, action: 'skipped', message: 'no_image', eventPayload: { title: product.title, thumbnail: product.thumbnail ?? null, images: product.images ?? null } };
    }

    if (product.ml_item_id) {
      await this.client.request(`/items/${product.ml_item_id}`, 'PUT', {
        price: product.price,
        available_quantity: Math.max(0, Math.floor(product.available_qty ?? 0)),
      });
      return { success: true, action: 'updated', mlItemId: product.ml_item_id, eventPayload: { price: product.price, available_quantity: product.available_qty } };
    }

    const payload = mapProductToMeli(product, categoryId);

    // Atributos de catálogo requeridos: derivar desde el producto o estacionar.
    const req = await this.getRequiredAttrs(categoryId);
    const sent = new Set((payload.attributes ?? []).map((a) => a.id.toUpperCase()));
    for (const attr of req) {
      const aid = (attr.id || '').toUpperCase();
      if (sent.has(aid)) continue;
      if (aid === 'GTIN') {
        if (!isValidEan(product.ean)) {
          return { success: true, action: 'skipped', message: 'missing_gtin', eventPayload: { title: product.title, category_id: categoryId } };
        }
        payload.attributes = [...(payload.attributes ?? []), { id: attr.id, value_name: String(product.ean).trim() }];
        sent.add(aid);
        continue;
      }
      if (aid === 'BRAND' || aid === 'MODEL' || aid === 'EAN') continue; // ya van en el mapper
      const derived = this.deriveAttr(attr, product);
      if (!derived) {
        return { success: true, action: 'skipped', message: 'missing_attributes', eventPayload: { title: product.title, missing: attr.id, category_id: categoryId } };
      }
      payload.attributes = [...(payload.attributes ?? []), derived];
      sent.add(aid);
    }

    let created: { item: { id: string }; paused: boolean };
    try {
      created = await this.createItem(payload, pauseNew);
    } catch (e) {
      // Atributos requeridos/condicionales que ML exige al publicar y que
      // nuestros datos no tienen (3704/7810/147): determinístico por producto,
      // estacionar en vez de reintentar cada 24 h con el mismo error.
      const msg = e instanceof Error ? e.message : String(e);
      if (/missing_catalog_required|missing_conditional_required|missing_required/i.test(msg)) {
        return {
          success: true,
          action: 'skipped',
          message: 'missing_attributes',
          eventPayload: { title: product.title, category_id: categoryId, ml_error: msg.slice(0, 300) },
        };
      }
      throw e;
    }
    const { item, paused } = created;
    return {
      success: true,
      action: 'created',
      mlItemId: item.id,
      eventPayload: { ml_item_id: item.id, category_id: categoryId, listing_status: paused ? 'paused' : 'active' },
    };
  }

  // ─── Atributos de catálogo requeridos (derivar o estacionar) ──────────────
  // Las categorías catalogadas de ML exigen atributos (PROCESSOR_BRAND,
  // PROCESSOR_MODEL, GTIN, tamaño de pantalla...). Si no podemos derivarlos de
  // los datos del producto, el ítem no publicable: se estaciona en vez de
  // reintentar cada 24 h con el mismo 3704/7810. (MeliAttrDef se declara a
  // nivel de módulo, arriba del archivo.)

  private reqAttrsCache = new Map<string, MeliAttrDef[]>();

  private async getRequiredAttrs(categoryId: string): Promise<MeliAttrDef[]> {
    const hit = this.reqAttrsCache.get(categoryId);
    if (hit) return hit;
    try {
      const list = await this.client.request<MeliAttrDef[]>(`/categories/${categoryId}/attributes`);
      const req = (list || []).filter((a) => a?.tags?.required || a?.tags?.catalog_required);
      this.reqAttrsCache.set(categoryId, req);
      return req;
    } catch {
      // si la API de categorías falla, no bloqueamos: el 3704 posterior
      // terminará de decidir vía el park por error de validación.
      this.reqAttrsCache.set(categoryId, []);
      return [];
    }
  }

  /** Deriva un atributo requerido desde los datos del producto, o null. */
  private deriveAttr(attr: MeliAttrDef, product: Product): MeliItemAttribute | null {
    const id = (attr.id || '').toUpperCase();
    const name = (attr.name || '').toLowerCase();
    const hay = `${product.brand ?? ''} ${product.title ?? ''}`.toLowerCase();
    const values = attr.values ?? [];
    const matchByKws = (kws: string[]): string | null => {
      // 1) el nombre del valor contiene alguna palabra clave
      for (const v of values) {
        const vn = (v.name || '').toLowerCase();
        if (vn && kws.some((k) => vn.includes(k))) return v.name;
      }
      // 2) el nombre completo del valor aparece en título/marca
      for (const v of values) {
        const vn = (v.name || '').toLowerCase();
        if (vn.length >= 3 && hay.includes(vn)) return v.name;
      }
      return null;
    };
    if (id === 'PROCESSOR_BRAND') {
      const v = matchByKws(['amd', 'intel']);
      return v ? { id: attr.id, value_name: v } : null;
    }
    if (id === 'PROCESSOR_MODEL') {
      const m = hay.match(/(ryzen\s*\d?\s*[\w-]+|core\s*i\d[\s-]*[\w-]+)/i);
      return m ? { id: attr.id, value_name: m[0].trim() } : null;
    }
    if (id.includes('CAMERA') || name.includes('cámara') || name.includes('camara')) {
      const v = matchByKws(['ptz', 'bullet', 'dome', 'domo', 'ip', 'wifi', 'color']);
      return v ? { id: attr.id, value_name: v } : null;
    }
    // Tipos numéricos (tamaño de pantalla, capacidad...) y cualquier otro
    // requerido sin fuente confiable en nuestros datos → no derivar.
    return null;
  }

  // Statement INSERT de evento listo para db.batch() (mismo shape que logMeliEvent).
  private eventStmt(db: D1Database, entityId: string, status: string, message: string, payload?: unknown): D1PreparedStatement {
    const payloadStr =
      payload === undefined || payload === null ? null : typeof payload === 'string' ? payload : JSON.stringify(payload);
    return db
      .prepare(`INSERT INTO meli_events (event_type, entity, entity_id, status, message, payload) VALUES ('meli_sync', 'product', ?, ?, ?, ?)`)
      .bind(entityId, status, message, payloadStr);
  }

  // Idempotente: si el producto ya tiene ml_item_id hace PUT (update); si no,
  // crea el ítem y guarda el ID devuelto en products.ml_item_id.
  async syncProduct(product: Product, meliCategoryId: string | null, db: D1Database): Promise<SyncProductResult> {
    const categoryId = meliCategoryId ?? resolveMeliCategoryId(product);

    if (!categoryId) {
      await logMeliEvent(db, {
        eventType: 'meli_sync',
        entity: 'product',
        entityId: product.id,
        status: 'skipped',
        message: 'missing_category',
        payload: { title: product.title, category_id: product.category_id, subcategory_name: product.subcategory_name },
      });
      return { success: true, action: 'skipped', message: 'missing_category' };
    }

    // ML rechaza ítems sin precio válido (HTTP 400): mejor saltear y registrar
    // que inundar meli_events con errores evitables en el sync completo.
    if (!product.price || product.price <= 0) {
      await logMeliEvent(db, {
        eventType: 'meli_sync',
        entity: 'product',
        entityId: product.id,
        status: 'skipped',
        message: 'invalid_price',
        payload: { title: product.title, price: product.price },
      });
      return { success: true, action: 'skipped', message: 'invalid_price' };
    }

    if ((product.title ?? '').trim().length < 3) {
      await logMeliEvent(db, {
        eventType: 'meli_sync',
        entity: 'product',
        entityId: product.id,
        status: 'skipped',
        message: 'invalid_title',
        payload: { title: product.title },
      });
      return { success: true, action: 'skipped', message: 'invalid_title' };
    }

    try {
      if (product.ml_item_id) {
        // Update existente: precio y stock son los campos sincronizables.
        await this.client.request(`/items/${product.ml_item_id}`, 'PUT', {
          price: product.price,
          available_quantity: Math.max(0, Math.floor(product.available_qty ?? 0)),
        });
        await logMeliEvent(db, {
          eventType: 'meli_sync',
          entity: 'product',
          entityId: product.id,
          status: 'updated',
          message: `Actualizado ${product.ml_item_id}`,
          payload: { price: product.price, available_quantity: product.available_qty },
        });
        return { success: true, action: 'updated', mlItemId: product.ml_item_id };
      }

      const payload = mapProductToMeli(product, categoryId);
      let pauseNew = false;
      try {
        const cfg = await db.prepare("SELECT value FROM app_config WHERE key = 'ml_create_status'").first<{ value: string }>();
        pauseNew = cfg?.value === 'paused';
      } catch {
        // tabla ausente → comportamiento por defecto (activo)
      }
      const { item } = await this.createItem(payload, pauseNew);

      // Vincula el ítem creado con el producto local.
      await db.prepare('UPDATE products SET ml_item_id = ? WHERE id = ?')
        .bind(item.id, product.id)
        .run();

      await logMeliEvent(db, {
        eventType: 'meli_sync',
        entity: 'product',
        entityId: product.id,
        status: 'created',
        message: `Creado ${item.id}`,
        payload: { ml_item_id: item.id, category_id: categoryId },
      });
      return { success: true, action: 'created', mlItemId: item.id };
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      await logMeliEvent(db, {
        eventType: 'meli_sync',
        entity: 'product',
        entityId: product.id,
        status: 'error',
        message,
        payload: {
          title: product.title,
          ml_item_id: product.ml_item_id ?? null,
          category_id: categoryId,
        },
      });
      throw e;
    }
  }

  // Un error por producto no corta la tanda: se registra y se sigue con el resto.
  async syncAllProducts(
    products: Product[],
    meliCategoryId: string | null,
    db: D1Database,
  ): Promise<{ created: number; updated: number; failed: number; skipped: number }> {
    const results = { created: 0, updated: 0, failed: 0, skipped: 0 };
    // Escrituras D1 agrupadas en un solo batch: cada producto consume 1
    // subrequest (el fetch a ML) en vez de ~4, respetando el límite de 50
    // subrequests por invocación del plan free.
    const writes: D1PreparedStatement[] = [];

    // app_config.ml_create_status = 'paused' → los ítems nuevos nacen pausados
    // en ML (la sincronización de precios/stock sigue corriendo igual).
    let pauseNew = false;
    try {
      const cfg = await db.prepare("SELECT value FROM app_config WHERE key = 'ml_create_status'").first<{ value: string }>();
      pauseNew = cfg?.value === 'paused';
    } catch {
      // tabla ausente → comportamiento por defecto (activo)
    }

    for (const product of products) {
      try {
        const res = await this.syncProductDry(product, meliCategoryId, pauseNew);
        if (res.action === 'created') {
          results.created++;
          writes.push(db.prepare('UPDATE products SET ml_item_id = ? WHERE id = ?').bind(res.mlItemId, product.id));
          writes.push(this.eventStmt(db, product.id, 'created', `Creado ${res.mlItemId}`, res.eventPayload));
        } else if (res.action === 'updated') {
          results.updated++;
          writes.push(this.eventStmt(db, product.id, 'updated', `Actualizado ${res.mlItemId}`, res.eventPayload));
        } else if (res.action === 'skipped') {
          results.skipped++;
          writes.push(this.eventStmt(db, product.id, 'skipped', res.message ?? 'skipped', res.eventPayload));
          // Imposibles de publicar con los datos actuales (sin categoría, sin
          // imagen, sin atributos/GTIN requeridos): estacionar en vez de
          // reintentar cada 24 h. Reversible vía ml_publish_skip = NULL.
          const PARK = ['missing_category', 'no_image', 'missing_attributes', 'missing_gtin'];
          if (PARK.includes(res.message ?? '')) {
            writes.push(db.prepare('UPDATE products SET ml_publish_skip = ? WHERE id = ?').bind(res.message, product.id));
          } else if (res.message === 'no_picture') {
            writes.push(db.prepare("UPDATE products SET ml_last_error_at = datetime('now') WHERE id = ?").bind(product.id));
          }
        } else {
          results.failed++;
        }
      } catch (e) {
        results.failed++;
        console.error(`Failed to sync ${product.title}:`, e);
        writes.push(this.eventStmt(db, product.id, 'error', e instanceof Error ? e.message : String(e), { title: product.title, ml_item_id: product.ml_item_id ?? null }));
        // Cooldown 24h: un producto que falla (atributos de categoría faltantes,
        // GTIN, etc.) no debe reintentarse cada corrida ni tapar a los sanos.
        writes.push(db.prepare("UPDATE products SET ml_last_error_at = datetime('now') WHERE id = ?").bind(product.id));
      }
    }

    if (writes.length) {
      try {
        await db.batch(writes);
      } catch (e) {
        console.error('[meli-sync] batch de escritura falló:', e);
      }
    }

    // Deja constancia de la última sincronización completa (la tabla puede no
    // existir todavía si la migración 022 no corrió).
    try {
      await db.prepare("UPDATE meli_tokens SET last_sync_at = datetime('now') WHERE id = 1").run();
    } catch (e) {
      console.error('No se pudo actualizar meli_tokens.last_sync_at:', e);
    }

    return results;
  }
}
