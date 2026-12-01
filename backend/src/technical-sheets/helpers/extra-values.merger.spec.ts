import { DepartmentFieldType } from '@prisma/client';
import {
  coerceExtraValue,
  mergeExtraValues,
  toJsonRecord,
} from './extra-values.merger';
import { FieldDefinitionInput } from './extra-values.validator';

const COST_CENTER_FIELD: FieldDefinitionInput = {
  fieldKey: 'costCenter',
  label: 'Centro de costos',
  fieldType: DepartmentFieldType.TEXT,
  isRequired: true,
  options: null,
};

const PAYROLL_DAY_FIELD: FieldDefinitionInput = {
  fieldKey: 'payrollDay',
  label: 'Día de pago',
  fieldType: DepartmentFieldType.NUMBER,
  isRequired: false,
  options: null,
};

const DEFINITIONS = [COST_CENTER_FIELD, PAYROLL_DAY_FIELD];

describe('coerceExtraValue', () => {
  it('converts numeric strings to numbers', () => {
    expect(coerceExtraValue(PAYROLL_DAY_FIELD, ' 30 ')).toBe(30);
  });

  it('trims text values', () => {
    expect(coerceExtraValue(COST_CENTER_FIELD, ' CC-01 ')).toBe('CC-01');
  });
});

describe('mergeExtraValues', () => {
  it('overwrites defined keys with incoming values', () => {
    const merged = mergeExtraValues(
      { costCenter: 'CC-OLD', payrollDay: 10 },
      { costCenter: 'CC-NEW', payrollDay: 15 },
      DEFINITIONS,
    );

    expect(merged).toEqual({ costCenter: 'CC-NEW', payrollDay: 15 });
  });

  it('removes keys when the incoming value is empty', () => {
    const merged = mergeExtraValues(
      { costCenter: 'CC-OLD', payrollDay: 10 },
      { costCenter: '', payrollDay: undefined },
      DEFINITIONS,
    );

    expect(merged).toEqual({});
  });

  it('preserves historical keys of deactivated or deleted fields', () => {
    const merged = mergeExtraValues(
      { legacyField: 'valor histórico' },
      { costCenter: 'CC-01' },
      DEFINITIONS,
    );

    expect(merged).toEqual({ legacyField: 'valor histórico', costCenter: 'CC-01' });
  });

  it('ignores unknown keys present in the payload', () => {
    const merged = mergeExtraValues({}, { injectedKey: 'no debería entrar' }, DEFINITIONS);

    expect(merged).toEqual({});
  });
});

describe('toJsonRecord', () => {
  it('returns an empty object for non-object JSON values', () => {
    expect(toJsonRecord(null)).toEqual({});
    expect(toJsonRecord('texto')).toEqual({});
    expect(toJsonRecord([1, 2])).toEqual({});
  });

  it('returns the object for valid JSON objects', () => {
    expect(toJsonRecord({ a: 1 })).toEqual({ a: 1 });
  });
});
