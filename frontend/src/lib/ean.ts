/**
 * Validación/normalización de EAN para GTIN (schema.org) y atributos ML.
 * Regla Google/ML: el GTIN debe ser válido (EAN-8, EAN-12/UPC o EAN-13 con
 * checksum correcto) u OMITIRSE. "0", "" y basura tipo "123530" son inválidos
 * y tiran el rich snippet (GSC) o el ítem entero (cause_id 7711 en ML).
 */

/** Checksum mod-10 del EAN-13. */
export function ean13ChecksumValid(code: string): boolean {
  if (!/^\d{13}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(code[i], 10) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  return check === parseInt(code[12], 10);
}

/** EAN-8, UPC (12) aceptan cualquier dígito de largo correcto; EAN-13 exige checksum. */
export function isValidEan(raw: string | null | undefined): boolean {
  const s = (raw ?? '').trim();
  if (/^\d{8}$|^\d{12}$/.test(s)) return true;
  return ean13ChecksumValid(s);
}

/** Devuelve el EAN saneado o null si no es publicable como GTIN. */
export function normalizeEan(raw: string | null | undefined): string | null {
  const s = (raw ?? '').trim();
  if (!s) return null;
  return isValidEan(s) ? s : null;
}