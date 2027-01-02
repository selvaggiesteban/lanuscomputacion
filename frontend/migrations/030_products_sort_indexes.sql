-- 030: índices de orden/filtros para variantes de categoría (sort/brand/subcategoría).
--
-- Complementa 029: las páginas de categoría con ?sort=, ?brand= o subcategoría
-- hacían temp B-tree / scan de toda la categoría (Computación ~2.050 filas) por
-- render frío. Con estos índices cada variante lee solo las filas que muestra.

-- Filtro por marca + orden por stock/fecha (página de categoría con ?brand=).
CREATE INDEX IF NOT EXISTS idx_products_cat_brand_sort
  ON products(category_id, brand, available_qty DESC, created_at DESC);

-- Orden por precio / novedades dentro de una categoría.
CREATE INDEX IF NOT EXISTS idx_products_cat_price
  ON products(category_id, price);

CREATE INDEX IF NOT EXISTS idx_products_cat_newest
  ON products(category_id, created_at DESC);

-- Orden por precio / novedades en /categoria/todas (sin filtro de categoría).
CREATE INDEX IF NOT EXISTS idx_products_price
  ON products(price);

CREATE INDEX IF NOT EXISTS idx_products_newest
  ON products(created_at DESC);

-- Conteo y faceta de marcas dentro de una subcategoría (evita escanear toda la
-- categoría padre; Computación tiene ~2.050 filas).
CREATE INDEX IF NOT EXISTS idx_products_cat_subcat_brand
  ON products(category_id, subcategory_name, brand, status);
