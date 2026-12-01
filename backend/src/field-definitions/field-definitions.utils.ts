import { BadRequestException } from '@nestjs/common';
import { DepartmentFieldType } from '@prisma/client';

const MIN_SELECT_OPTIONS = 1;

/**
 * Valida y normaliza las opciones de un campo SELECT.
 * - Para tipos no SELECT descarta cualquier opción enviada.
 * - Para SELECT exige al menos una opción, recorta espacios y elimina duplicados.
 */
export function validateAndNormalizeSelectOptions(
  fieldType: DepartmentFieldType,
  options: unknown,
): string[] | null {
  if (fieldType !== DepartmentFieldType.SELECT) {
    return null;
  }

  const rawOptions: unknown[] = Array.isArray(options) ? options : [];

  const normalizedOptions = Array.from(
    new Set(
      rawOptions
        .filter((option): option is string => typeof option === 'string')
        .map((option) => option.trim())
        .filter((option) => option.length > 0),
    ),
  );

  if (normalizedOptions.length < MIN_SELECT_OPTIONS) {
    throw new BadRequestException(
      'Un campo de tipo SELECT debe definir al menos una opción.',
    );
  }

  return normalizedOptions;
}

/** Calcula el siguiente orden de presentación disponible (puro). */
export function resolveNextDisplayOrder(maxDisplayOrder: number): number {
  return maxDisplayOrder + 1;
}
