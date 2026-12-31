-- 026: cola de sincronización de precio/stock hacia Mercado Libre.
--
-- Hasta ahora el cron /api/cron/ml-sync solo creaba ítems nuevos (productos
-- sin ml_item_id). Los ítems ya publicados nunca recibían actualizaciones
-- automáticas de precio/stock cuando cambiaba el dólar (sync-elit), una venta
-- o una edición en el panel.
--
-- Solución: un trigger marca ml_sync_dirty=1 cuando cambian price o
-- available_qty de un producto con ml_item_id. /api/cron/ml-price-sync drena
-- la cola en lotes acotados (1 PUT a ML por producto) y limpia la marca.
ALTER TABLE products ADD COLUMN ml_sync_dirty INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN ml_sync_dirty_at TEXT;

CREATE INDEX IF NOT EXISTS idx_products_ml_dirty
  ON products(ml_sync_dirty, ml_sync_dirty_at)
  WHERE ml_sync_dirty = 1;

CREATE TRIGGER IF NOT EXISTS trg_products_ml_dirty
AFTER UPDATE OF price, available_qty ON products
FOR EACH ROW
WHEN NEW.ml_item_id IS NOT NULL
  AND NEW.ml_item_id <> ''
  AND (OLD.price IS NOT NEW.price OR OLD.available_qty IS NOT NEW.available_qty)
BEGIN
  UPDATE products
     SET ml_sync_dirty = 1,
         ml_sync_dirty_at = strftime('%Y-%m-%d %H:%M:%f', 'now')
   WHERE id = NEW.id;
END;

-- Backfill único: los ítems activos ya publicados se encolan una vez para
-- alinear en ML el precio/stock actual de D1 (los precios cambiaron con el
-- recálculo del dólar y nunca se empujaron).
UPDATE products
   SET ml_sync_dirty = 1,
       ml_sync_dirty_at = strftime('%Y-%m-%d %H:%M:%f', 'now')
 WHERE ml_item_id IS NOT NULL
   AND ml_item_id <> ''
   AND status <> 'archived';

-- Limpieza del checkpoint legacy (fila vieja en 'running' de octubre, no la usa
-- ningún código actual).
UPDATE ml_sync_checkpoint
   SET status = 'failed',
       completed_at = datetime('now'),
       error_message = 'stale legacy checkpoint cleanup (migration 026)',
       updated_at = datetime('now')
 WHERE status = 'running';
