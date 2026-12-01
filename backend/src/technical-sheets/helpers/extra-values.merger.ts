import { DepartmentFieldType, Prisma } from '@prisma/client';
import {
  ExtraValues,
  FieldDefinitionInput,
  isEmptyExtraValue,
} from './extra-values.validator';

/** Convierte un valor JSONB de Prisma a un objeto tipado de forma segura. */
export function toJsonRecord(value: Prisma.JsonValue): ExtraValues {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as ExtraValues;
  }
  return {};
}

/** Adapta un objeto de valores extras al tipo de entrada JSON de Prisma. */
export function toInputJsonValue(values: ExtraValues): Prisma.InputJsonValue {
  return values as unknown as Prisma.InputJsonValue;
}

/** Normaliza un valor individual según el tipo de dato de la definición. */
export function coerceExtraValue(
  definition: FieldDefinitionInput,
  value: unknown,
): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmedValue = value.trim();

  switch (definition.fieldType) {
    case DepartmentFieldType.NUMBER:
      return Number(trimmedValue);
    case DepartmentFieldType.TEXT:
    case DepartmentFieldType.TEXTAREA:
    case DepartmentFieldType.DATE:
    case DepartmentFieldType.SELECT:
      return trimmedValue;
    default:
      return value;
  }
}

/**
 * Normaliza únicamente las claves definidas activamente y con valor;
 * cualquier clave histórica ajena a las definiciones se conserva intacta.
 */
export function coerceExtraValues(
  definitions: FieldDefinitionInput[],
  values: ExtraValues,
): ExtraValues {
  const coerced: ExtraValues = {};

  for (const definition of definitions) {
    if (definition.fieldKey in values && !isEmptyExtraValue(values[definition.fieldKey])) {
      coerced[definition.fieldKey] = coerceExtraValue(definition, values[definition.fieldKey]);
    }
  }

  return coerced;
}

/**
 * Combina los valores históricos con los enviados sin perder información:
 * - Solo se actualizan las claves presentes en las definiciones activas.
 * - Un valor vacío elimina la clave (permite limpiar campos opcionales).
 * - Las claves de campos eliminados/inactivos se preservan (historial).
 * - Las claves desconocidas en el payload se descartan (sin basura).
 */
export function mergeExtraValues(
  existingValues: ExtraValues,
  incomingValues: ExtraValues,
  definitions: FieldDefinitionInput[],
): ExtraValues {
  const merged: ExtraValues = { ...existingValues };

  for (const definition of definitions) {
    if (!(definition.fieldKey in incomingValues)) {
      continue;
    }

    const incomingValue = incomingValues[definition.fieldKey];

    if (isEmptyExtraValue(incomingValue)) {
      delete merged[definition.fieldKey];
      continue;
    }

    merged[definition.fieldKey] = coerceExtraValue(definition, incomingValue);
  }

  return merged;
}
