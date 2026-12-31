-- Eliminación completa del módulo NFC (Opción B: /p/* y /nfc/guia pasan a 404).
-- Aplicar SOLO después de desplegar el código sin referencias NFC y de guardar
-- el backup de nfc_cards y nfc_scans fuera del repositorio.
DROP INDEX IF EXISTS idx_nfc_scans_date;
DROP INDEX IF EXISTS idx_nfc_scans_card;
DROP TABLE IF EXISTS nfc_scans;
DROP INDEX IF EXISTS idx_nfc_cards_active;
DROP INDEX IF EXISTS idx_nfc_cards_slug;
DROP INDEX IF EXISTS idx_nfc_cards_number;
DROP TABLE IF EXISTS nfc_cards;
