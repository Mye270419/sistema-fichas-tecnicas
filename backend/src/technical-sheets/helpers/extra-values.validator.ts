import { DepartmentFieldType } from '@prisma/client';
import { ErrorDetail } from '../../common/filters/global-exception.filter';

export type ExtraValues = Record<string, unknown>;

/** Forma mínima que el validador necesita de una definición de campo. */
export interface FieldDefinitionInput {
  fieldKey: string;
  label: string;
  fieldType: DepartmentFieldType;
  isRequired: boolean;
  options: string[] | null;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Indica si un valor enviado representa un campo vacío. */
export function isEmptyExtraValue(value: unknown): boolean {
  if (value === undefined || value === null) {
    return true;
  }
  return typeof value === 'string' && value.trim().length === 0;
}

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  return !Number.isNaN(Date.parse(value));
}

function isNumericValue(value: unknown): boolean {
  if (typeof value === 'number') {
    return Number.isFinite(value);
  }
  if (typeof value === 'string') {
    return value.trim().length > 0 && Number.isFinite(Number(value));
  }
  return false;
}

/** Valida un valor escalar contra su definición. Devuelve `null` si es válido. */
function validateScalarValue(
  definition: FieldDefinitionInput,
  value: unknown,
): string | null {
  const label = `"${definition.label}"`;

  switch (definition.fieldType) {
    case DepartmentFieldType.TEXT:
    case DepartmentFieldType.TEXTAREA:
      return typeof value === 'string'
        ? null
        : `El campo ${label} debe ser de tipo texto.`;

    case DepartmentFieldType.NUMBER:
      return isNumericValue(value)
        ? null
        : `El campo ${label} debe ser de tipo número.`;

    case DepartmentFieldType.DATE:
      return typeof value === 'string' && isValidIsoDate(value.trim())
        ? null
        : `El campo ${label} debe ser una fecha válida (AAAA-MM-DD).`;

    case DepartmentFieldType.BOOLEAN:
      return typeof value === 'boolean'
        ? null
        : `El campo ${label} debe ser de tipo booleano.`;

    case DepartmentFieldType.SELECT: {
      if (typeof value !== 'string') {
        return `El campo ${label} debe ser de tipo texto.`;
      }
      const allowedOptions = definition.options ?? [];
      return allowedOptions.includes(value)
        ? null
        : `El campo ${label} contiene una opción no permitida.`;
    }

    default:
      return `El campo ${label} tiene un tipo de dato no soportado.`;
  }
}

/**
 * Valida un objeto de valores extras contra las definiciones activas
 * del departamento: obligatoriedad, tipo de dato y opciones permitidas.
 * Función pura y fácil de probar.
 */
export function validateExtraValues(
  definitions: FieldDefinitionInput[],
  values: ExtraValues,
): ErrorDetail[] {
  const issues: ErrorDetail[] = [];

  for (const definition of definitions) {
    const value = values[definition.fieldKey];

    if (isEmptyExtraValue(value)) {
      if (definition.isRequired) {
        issues.push({
          fieldKey: definition.fieldKey,
          message: `El campo "${definition.label}" es obligatorio.`,
        });
      }
      continue;
    }

    const typeIssue = validateScalarValue(definition, value);
    if (typeIssue) {
      issues.push({ fieldKey: definition.fieldKey, message: typeIssue });
    }
  }

  return issues;
}
