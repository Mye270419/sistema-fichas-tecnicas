import { DepartmentFieldType, DepartmentFieldDefinition, Prisma } from '@prisma/client';

export interface FieldDefinitionResponse {
  id: string;
  departmentId: string;
  fieldKey: string;
  label: string;
  fieldType: DepartmentFieldType;
  isRequired: boolean;
  options: string[] | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Normaliza el JSONB `options` a un arreglo de cadenas.
 * Valores corruptos o de otro tipo se descartan de forma segura.
 */
export function normalizeSelectOptions(options: unknown): string[] | null {
  if (!Array.isArray(options)) {
    return null;
  }
  const stringOptions = options.filter((item): item is string => typeof item === 'string');
  return stringOptions.length > 0 ? stringOptions : null;
}

export function toFieldDefinitionResponse(
  definition: DepartmentFieldDefinition,
): FieldDefinitionResponse {
  return {
    id: definition.id,
    departmentId: definition.departmentId,
    fieldKey: definition.fieldKey,
    label: definition.label,
    fieldType: definition.fieldType,
    isRequired: definition.isRequired,
    options: normalizeSelectOptions(definition.options),
    displayOrder: definition.displayOrder,
    isActive: definition.isActive,
    createdAt: definition.createdAt,
    updatedAt: definition.updatedAt,
  };
}

export type FieldDefinitionWhereInput = Prisma.DepartmentFieldDefinitionWhereInput;

/** Constructor puro del filtro de definiciones por departamento. */
export function buildFieldDefinitionWhere(
  departmentId: string,
  includeInactive: boolean,
): FieldDefinitionWhereInput {
  return {
    departmentId,
    ...(includeInactive ? {} : { isActive: true }),
  };
}
