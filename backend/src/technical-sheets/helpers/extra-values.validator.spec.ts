import { DepartmentFieldType } from '@prisma/client';
import {
  FieldDefinitionInput,
  validateExtraValues,
} from './extra-values.validator';

const TEXT_FIELD: FieldDefinitionInput = {
  fieldKey: 'costCenter',
  label: 'Centro de costos',
  fieldType: DepartmentFieldType.TEXT,
  isRequired: true,
  options: null,
};

const SELECT_FIELD: FieldDefinitionInput = {
  fieldKey: 'contractType',
  label: 'Tipo de contrato',
  fieldType: DepartmentFieldType.SELECT,
  isRequired: true,
  options: ['Indefinido', 'Término fijo'],
};

const NUMBER_FIELD: FieldDefinitionInput = {
  fieldKey: 'payrollDay',
  label: 'Día de pago',
  fieldType: DepartmentFieldType.NUMBER,
  isRequired: false,
  options: null,
};

const DATE_FIELD: FieldDefinitionInput = {
  fieldKey: 'hiringDate',
  label: 'Fecha de ingreso',
  fieldType: DepartmentFieldType.DATE,
  isRequired: false,
  options: null,
};

describe('validateExtraValues', () => {
  it('returns no issues when all values are valid', () => {
    const issues = validateExtraValues([TEXT_FIELD, SELECT_FIELD, NUMBER_FIELD, DATE_FIELD], {
      costCenter: 'CC-CONT-01',
      contractType: 'Indefinido',
      payrollDay: 15,
      hiringDate: '2026-01-31',
    });

    expect(issues).toHaveLength(0);
  });

  it('reports required fields that are missing', () => {
    const issues = validateExtraValues([TEXT_FIELD, SELECT_FIELD], {});

    expect(issues).toHaveLength(2);
    expect(issues.map((issue) => issue.fieldKey)).toEqual(['costCenter', 'contractType']);
  });

  it('accepts numeric strings for NUMBER fields', () => {
    const issues = validateExtraValues([NUMBER_FIELD], { payrollDay: '30' });

    expect(issues).toHaveLength(0);
  });

  it('rejects values that are not allowed in a SELECT field', () => {
    const issues = validateExtraValues([SELECT_FIELD], { contractType: 'Práctica' });

    expect(issues).toHaveLength(1);
    expect(issues[0]?.fieldKey).toBe('contractType');
    expect(issues[0]?.message).toContain('opción no permitida');
  });

  it('rejects malformed dates', () => {
    const issues = validateExtraValues([DATE_FIELD], { hiringDate: '31/01/2026' });

    expect(issues).toHaveLength(1);
    expect(issues[0]?.fieldKey).toBe('hiringDate');
  });

  it('ignores empty optional values', () => {
    const issues = validateExtraValues([NUMBER_FIELD, DATE_FIELD], {
      payrollDay: '',
      hiringDate: null,
    });

    expect(issues).toHaveLength(0);
  });
});
