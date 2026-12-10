import { TECHNICAL_SHEET_STATUS_LABELS } from './constants';
import { describeMaintenanceValue, MAINTENANCE_FIELDS, MAINTENANCE_STATUS_LABELS } from './maintenance';
import type { DepartmentFieldDefinition, SheetHistoryEvent, TechnicalSheetStatus } from './types';

export const HISTORY_ACTION_LABELS: Record<SheetHistoryEvent['action'], string> = {
  CREATED: 'Ficha registrada',
  UPDATED: 'Ficha actualizada',
  RECORDED: 'Nota registrada',
  CLOSED: 'Ficha cerrada',
  PREEXISTING: 'Ficha incorporada a la bitácora',
  DELETED: 'Ficha eliminada',
};

const GENERAL_LABELS: Record<string, string> = {
  title: 'Equipo o modelo',
  assignedTo: 'Solicitante',
  location: 'Ubicación',
  status: 'Estado',
  notes: 'Problema reportado / notas',
  scheduleActivity: 'Actividad del cronograma',
};

export function formatHistoryValue(field: string, value: unknown, structured: boolean): string {
  if (field === 'scheduleActivity') {
    if (value && typeof value === 'object' && 'code' in value && 'site' in value) return `${value.code} · ${value.site}`;
    return 'Fuera de cronograma';
  }
  if (value == null || value === '') return '—';
  if (field === 'status') {
    const labels = structured ? MAINTENANCE_STATUS_LABELS : TECHNICAL_SHEET_STATUS_LABELS;
    return labels[value as TechnicalSheetStatus] ?? String(value);
  }
  if (field.startsWith('maintenance.')) {
    const formatted = describeMaintenanceValue(field.slice('maintenance.'.length), value);
    if (formatted !== undefined) return formatted;
  }
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

export function historyFieldLabels(definitions: Pick<DepartmentFieldDefinition, 'fieldKey' | 'label'>[]) {
  return Object.fromEntries([
    ...Object.entries(GENERAL_LABELS),
    ...Object.entries(MAINTENANCE_FIELDS).map(([key, label]) => [`maintenance.${key}`, label]),
    ...definitions.map(({ fieldKey, label }) => [`extraValues.${fieldKey}`, label]),
  ]);
}
