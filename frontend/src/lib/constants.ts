import type { DepartmentFieldType, TechnicalSheetStatus } from './types';

export const TECHNICAL_SHEET_STATUS_LABELS: Record<TechnicalSheetStatus, string> = {
  ACTIVE: 'Activa',
  IN_REVIEW: 'En revisión',
  ARCHIVED: 'Archivada',
};

export const TECHNICAL_SHEET_STATUS_OPTIONS: TechnicalSheetStatus[] = [
  'ACTIVE',
  'IN_REVIEW',
  'ARCHIVED',
];

export const FIELD_TYPE_LABELS: Record<DepartmentFieldType, string> = {
  TEXT: 'Texto corto',
  NUMBER: 'Número',
  DATE: 'Fecha',
  BOOLEAN: 'Sí / No',
  SELECT: 'Selección',
  TEXTAREA: 'Texto largo',
};

export const FIELD_TYPE_OPTIONS: DepartmentFieldType[] = [
  'TEXT',
  'NUMBER',
  'DATE',
  'BOOLEAN',
  'SELECT',
  'TEXTAREA',
];

export const PAGE_SIZE_OPTIONS: number[] = [10, 20, 50];

export const DEFAULT_PAGE_SIZE = 10;

export const SEARCH_DEBOUNCE_MS = 350;

export const DYNAMIC_FIELDS_LOADING_LABEL = 'Cargando campos del departamento...';

export const DYNAMIC_FIELDS_EMPTY_LABEL =
  'Este departamento aún no tiene campos extras configurados.';
