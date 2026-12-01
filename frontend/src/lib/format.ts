import type { DepartmentFieldType, ExtraValues } from './types';

const EMPTY_DISPLAY_VALUE = '—';

/** Formatea una fecha ISO (AAAA-MM-DD) en formato local legible. */
export function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(date);
}

/** Formatea una fecha con hora para marcas de auditoría (createdAt/updatedAt). */
export function formatDateTime(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) {
    return isoDateTime;
  }
  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

/**
 * Convierte el valor almacenado en `extraValues` a texto visible
 * según el tipo de dato de su definición.
 */
export function formatExtraValue(
  fieldType: DepartmentFieldType,
  value: unknown,
): string {
  if (value === undefined || value === null || value === '') {
    return EMPTY_DISPLAY_VALUE;
  }

  switch (fieldType) {
    case 'BOOLEAN':
      return value === true ? 'Sí' : 'No';
    case 'DATE':
      return typeof value === 'string' ? formatDate(value) : String(value);
    case 'NUMBER':
      return typeof value === 'number' ? String(value) : String(value);
    default:
      return String(value);
  }
}

/**
 * Convierte el texto de un textarea/inputs de opciones en un arreglo
 * limpio: sin espacios sobrantes, sin vacíos y sin duplicados.
 */
export function parseOptionsInput(rawInput: string): string[] {
  const seenOptions = new Set<string>();
  const options: string[] = [];

  for (const chunk of rawInput.split('\n')) {
    const option = chunk.trim();
    if (option.length > 0 && !seenOptions.has(option)) {
      seenOptions.add(option);
      options.push(option);
    }
  }

  return options;
}

/** Serializa las opciones actuales para precargar el campo de texto. */
export function serializeOptionsInput(options: string[] | null): string {
  return options ? options.join('\n') : '';
}

/** Limpia los valores extras eliminando las claves sin valor definido. */
export function pickDefinedExtraValues(values: ExtraValues): ExtraValues {
  const cleaned: ExtraValues = {};
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value;
    }
  }
  return cleaned;
}
