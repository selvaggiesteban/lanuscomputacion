-- 029: índices compuestos para reducir filas leídas en D1 (cuota free tier).
--
-- Las páginas de producto y categoría ordenan por available_qty DESC, created_at DESC
-- con filtros por category_id/status, y las facetas agrupan por brand / calculan
-- MIN/MAX(price). Sin estos índices SQLite escaneaba toda la tabla (o todos los
-- productos de una categoría, p. ej. Computación ~2.050 filas) por cada render frío.

-- Listado por categoría (incluye archivados) y productos relacionados.
CREATE INDEX IF NOT EXISTS idx_products_cat_sort
  ON products(category_id, available_qty DESC, created_at DESC);

-- Listado general (/categoria/todas) ordenado por stock/fecha.
CREATE INDEX IF NOT EXISTS idx_products_sort_qty
  ON products(available_qty DESC, created_at DESC);

-- Rango de precios MIN/MAX y orden por precio dentro de una categoría.
CREATE INDEX IF NOT EXISTS idx_products_cat_status_price
  ON products(category_id, status, price);

-- Faceta de marcas y conteo filtrado por marca dentro de una categoría.
CREATE INDEX IF NOT EXISTS idx_products_cat_brand_status
  ON products(category_id, brand, status);

-- Más vendidos de la home (orden por sold_qty).
CREATE INDEX IF NOT EXISTS idx_products_status_sold
  ON products(status, sold_qty DESC, created_at DESC);
