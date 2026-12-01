import { BadRequestException } from '@nestjs/common';
import { DepartmentFieldType } from '@prisma/client';
import {
  resolveNextDisplayOrder,
  validateAndNormalizeSelectOptions,
} from './field-definitions.utils';

describe('validateAndNormalizeSelectOptions', () => {
  it('returns null for non SELECT field types', () => {
    expect(
      validateAndNormalizeSelectOptions(DepartmentFieldType.TEXT, ['ignorada']),
    ).toBeNull();
  });

  it('trims, removes empties and deduplicates options', () => {
    const options = validateAndNormalizeSelectOptions(DepartmentFieldType.SELECT, [
      ' Indefinido ',
      'Término fijo',
      '',
      'Indefinido',
    ]);

    expect(options).toEqual(['Indefinido', 'Término fijo']);
  });

  it('treats corrupted option payloads as empty and rejects them', () => {
    expect(() =>
      validateAndNormalizeSelectOptions(
        DepartmentFieldType.SELECT,
        'no-es-un-arreglo' as unknown as string[],
      ),
    ).toThrow(BadRequestException);
  });

  it('throws when a SELECT field has no usable options', () => {
    expect(() =>
      validateAndNormalizeSelectOptions(DepartmentFieldType.SELECT, []),
    ).toThrow(BadRequestException);
  });
});

describe('resolveNextDisplayOrder', () => {
  it('increments the maximum existing order', () => {
    expect(resolveNextDisplayOrder(0)).toBe(1);
    expect(resolveNextDisplayOrder(7)).toBe(8);
  });
});
