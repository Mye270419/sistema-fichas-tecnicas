const CODE_SEQUENCE_PADDING = 4;
const CODE_SEPARATOR = '-';

/**
 * Construye el código de una ficha técnica: prefijo del departamento
 * más secuencia con relleno de ceros (ej: CONT-0001).
 */
export function formatSheetCode(departmentCode: string, sequence: number): string {
  const paddedSequence = String(sequence).padStart(CODE_SEQUENCE_PADDING, '0');
  return `${departmentCode}${CODE_SEPARATOR}${paddedSequence}`;
}

/** Extrae la secuencia numérica de un código existente (0 si no es válido). */
export function extractSheetSequence(sheetCode: string): number {
  const parts = sheetCode.split(CODE_SEPARATOR);
  const lastPart = parts[parts.length - 1];
  const sequence = Number(lastPart);
  return Number.isFinite(sequence) ? sequence : 0;
}

/** Calcula el siguiente código disponible a partir del último código emitido. */
export function nextSheetCode(departmentCode: string, lastSheetCode: string | null): string {
  const lastSequence = lastSheetCode ? extractSheetSequence(lastSheetCode) : 0;
  return formatSheetCode(departmentCode, lastSequence + 1);
}
