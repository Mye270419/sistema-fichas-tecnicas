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

export const REPORT_TIME_ZONE = 'America/La_Paz';

const dateTimeFormatter = new Intl.DateTimeFormat('es-BO', {
  timeZone: REPORT_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** Muestra una marca de auditoría con fecha y hora de Bolivia. */
export function formatDateTime(value: string | Date): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return dateTimeFormatter.format(date);
}

export function excelDateTime(date: Date): number {
  const values = Object.fromEntries(dateTimeFormatter.formatToParts(date).map(({ type, value }) => [type, value]));
  const localClock = Date.UTC(
    Number(values.year), Number(values.month) - 1, Number(values.day),
    Number(values.hour), Number(values.minute), Number(values.second),
  );
  // Excel guarda la fecha como días desde su época y no almacena zona horaria.
  return localClock / 86_400_000 + 25_569;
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
