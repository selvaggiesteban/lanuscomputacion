// Redirecciones 301 de URLs legacy detectadas en GSC (404/duplicados).
// Se aplican en middleware.ts antes del render y de la caché edge.

/** Categorías viejas -> slug actual de categoría o subcategoría. */
export const LEGACY_CATEGORY_REDIRECTS: Record<string, string> = {
  'unidad-de-energia': 'fuentes-estabilizadores',
  'hardware': 'computacion',
  'accesorios': 'computacion',
  'insumos': 'impresion',
  'componentes-de-pc': 'componentes-pc',
  'imagen': 'impresion',
  'estuches': 'accesorios-celulares',
  'conectividad': 'conectividad-redes',
  'perif-ricos': 'perifericos',
  'seguridad': 'camaras-accesorios',
  'impresoras': 'impresion',
  'simuladores': 'consolas-videojuegos',
  'computadoras': 'pc',
  'celulares': 'celulares-telefonos',
};

/** Páginas de servicios con slug viejo -> slug actual. */
export const LEGACY_SERVICE_REDIRECTS: Record<string, string> = {
  'gestion-meta-ads': 'gestion-de-meta-ads',
  'gestion-google-ads': 'gestion-de-google-ads',
  'desarrollo-de-sitios-web': 'desarrollo-de-sitios-webs',
  'automatizaciones-inteligencia-artificial': 'automatizaciones-ia',
  'agencia-marketing-digital-lanus': 'agencia-marketing-digital-lan%C3%BAs',
};

/** Rutas viejas sin slug -> destino actual. */
export const LEGACY_STATIC_REDIRECTS: Record<string, string> = {
  '/categoria': '/categoria/todas',
  '/productos': '/categoria/todas',
  '/politica-de-devolucion': '/politica-de-devoluciones',
};

export const LEGACY_CATEGORY_PREFIX = '/categoria/';
export const LEGACY_SERVICE_PREFIX = '/servicios/';
export const LEGACY_PRODUCT_LIST_PREFIX = '/productos/';
export const LEGACY_PRODUCT_PREFIX = '/producto/';
