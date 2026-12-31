/**
 * Validación/normalización de EAN para GTIN (schema.org) y atributos ML.
 * Regla Google/ML: el GTIN debe ser válido (EAN-8, EAN-12/UPC o EAN-13 con
 * checksum correcto) u OMITIRSE. "0", "" y basura tipo "123530" son inválidos
 * y tiran el rich snippet (GSC) o el ítem entero (cause_id 7711 en ML).
 */

/** Checksum mod-10 genérico: dígito verificador del código de largo len. */
function checksumValid(code: string, len: number): boolean {
  if (code.length !== len || !/^\d+$/.test(code)) return false;
  // EAN-8 y EAN-13 ponderan 3/1 alternos desde la izquierda; UPC-A (12) 3/1 también
  let sum = 0;
  for (let i = 0; i < len - 1; i++) {
    sum += parseInt(code[i], 10) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  return check === parseInt(code[len - 1], 10);
}

export function ean13ChecksumValid(code: string): boolean {
  return checksumValid(code, 13);
}

/**
 * EAN publicable como GTIN: EAN-8, UPC (12) y EAN-13 CON checksum mod-10
 * válido. ML rechaza identificadores con checksum inválido (cause 7711
 * invalid_format) — mejor omitir que enviar basura.
 */
export function isValidEan(raw: unknown): boolean {
  const s = toEanString(raw);
  if (/^\d{8}$/.test(s)) return checksumValid(s, 8);
  if (/^\d{12}$/.test(s)) return checksumValid(s, 12);
  return checksumValid(s, 13);
}

/** Convierte el EAN de cualquier fuente (string o número) a string seguro. */
function toEanString(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  return String(raw).trim();
}

/** Devuelve el EAN saneado o null si no es publicable como GTIN. */
export function normalizeEan(raw: unknown): string | null {
  const s = toEanString(raw);
  if (!s) return null;
  return isValidEan(s) ? s : null;
}