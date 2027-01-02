-- 028: normalización de categorías aprobada (ene-2027).
--
-- Backup previo fuera del repo:
-- C:\Users\Esteban Selvaggi\AppData\Local\Temp\opencode\backup-category-normalization-20270102
--
-- Objetivos:
-- 1) Crear/confirmar Periféricos y Monitores y Accesorios bajo Computación.
-- 2) Mover Mouses/Teclados/Mouse Pads/Punteros -> Periféricos.
-- 3) Mover Bases Notebook/Kit -> Tablets y Accesorios.
-- 4) Corregir category_id inválidos de dos productos publicados de ML.
-- 5) Mover monitores y soportes de monitor de Electrónica/Televisores a
--    Computación/Monitores y Accesorios.
-- 6) Dejar sin tocar los archivados atípicos (Garantías, Software, Luces,
--    Silla Gamer) y productos de Televisores que no son monitores.

-- 1) Categorías canónicas ----------------------------------------------------
INSERT INTO categories (id, name, slug, parent_id, level, picture, is_active, created_at)
VALUES ('sub_computacion_perifericos', 'Periféricos', 'perifericos', 'cat_computacion', 1, '', 1, datetime('now'))
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  slug = excluded.slug,
  parent_id = excluded.parent_id,
  level = excluded.level,
  is_active = 1;

INSERT INTO categories (id, name, slug, parent_id, level, picture, is_active, created_at)
VALUES ('sub_computacion_monitores', 'Monitores y Accesorios', 'monitores-accesorios', 'cat_computacion', 1, '', 1, datetime('now'))
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  slug = excluded.slug,
  parent_id = excluded.parent_id,
  level = excluded.level,
  is_active = 1;

-- 2) Periféricos: 272 productos (166 publicados + 106 archivados) ------------
UPDATE products
   SET category_id = 'cat_computacion',
       subcategory_name = 'sub_computacion_perifericos'
 WHERE category_id = 'cat_computacion'
   AND LOWER(TRIM(subcategory_name)) IN ('mouses', 'teclados', 'mouse pads', 'punteros');

-- 3) Tablets y Accesorios: 8 productos (4 publicados + 4 archivados) ---------
UPDATE products
   SET category_id = 'cat_computacion',
       subcategory_name = 'sub_computacion_tablets'
 WHERE category_id = 'cat_computacion'
   AND LOWER(TRIM(subcategory_name)) IN ('bases notebook', 'kit');

-- 4) IDs de categoría inválidos en dos publicados ---------------------------
UPDATE products
   SET category_id = 'cat_computacion',
       subcategory_name = 'sub_computacion_pc'
 WHERE id = 'ml_MLA1112752290';

UPDATE products
   SET category_id = 'cat_computacion',
       subcategory_name = 'sub_computacion_impresion'
 WHERE id = 'ml_MLA36755639';

-- 5) Monitores y soportes desde Electrónica/Televisores:
--    80 productos (75 monitores + 5 soportes; 27 publicados + 53 archivados).
UPDATE products
   SET category_id = 'cat_computacion',
       subcategory_name = 'sub_computacion_monitores'
 WHERE category_id = 'cat_electronica'
   AND LOWER(TRIM(subcategory_name)) IN ('televisores', 'sub_electronica_televisores')
   AND LOWER(COALESCE(title, '')) LIKE '%monitor%';
