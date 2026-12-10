import { TECHNICAL_SHEET_STATUS_LABELS } from './constants';
import { describeMaintenanceValue, MAINTENANCE_FIELDS, MAINTENANCE_STATUS_LABELS } from './maintenance';
import { formatHistoryValue, historyFieldLabels, HISTORY_ACTION_LABELS } from './sheet-history';
import type { Maintenance, SheetExportRow, SheetReportFieldDefinition, TechnicalSheet } from './types';
import { formatExtraValue } from './format';

type ReportValue = string | Date;

interface ReportTable {
  name: string;
  columns: { label: string; excelWidth: number }[];
  rows: ReportValue[][];
}

export interface SheetReport {
  title: string;
  filename: string;
  landscape: boolean;
  tables: ReportTable[];
}

function statusLabel(status: TechnicalSheet['status'], hasMaintenance: boolean): string {
  return (hasMaintenance ? MAINTENANCE_STATUS_LABELS : TECHNICAL_SHEET_STATUS_LABELS)[status];
}

export function listSheetReport(items: SheetExportRow[]): SheetReport {
  const columns = [
    { label: 'Código', excelWidth: 16 },
    { label: 'Equipo', excelWidth: 30 },
    { label: 'Departamento', excelWidth: 24 },
    { label: 'Solicitante', excelWidth: 24 },
    { label: 'Ubicación', excelWidth: 24 },
    { label: 'Estado', excelWidth: 21 },
    { label: 'Registro (hora de Bolivia)', excelWidth: 27 },
    { label: 'Actualización (hora de Bolivia)', excelWidth: 30 },
  ];
  return {
    title: 'Fichas técnicas',
    filename: 'fichas-tecnicas',
    landscape: true,
    tables: [{
      name: 'Fichas técnicas',
      columns,
      rows: items.map((item) => [
        item.code, item.title, `${item.department.code} - ${item.department.name}`,
        item.assignedTo, item.location, statusLabel(item.status, item.hasMaintenance),
        new Date(item.createdAt), new Date(item.updatedAt),
      ]),
    }],
  };
}

export function buildExtraValueRows(
  sheet: TechnicalSheet,
  definitions: SheetReportFieldDefinition[],
): { id: string; label: string; value: string }[] {
  const rows: { id: string; label: string; value: string }[] = [];
  const renderedKeys = new Set<string>();

  for (const definition of definitions) {
    if (!(Object.prototype.hasOwnProperty.call(sheet.extraValues, definition.fieldKey))) {
      continue;
    }
    rows.push({
      id: definition.id,
      label: definition.label,
      value: formatExtraValue(definition.fieldType, sheet.extraValues[definition.fieldKey]),
    });
    renderedKeys.add(definition.fieldKey);
  }

  // Valores históricos cuya definición fue eliminada: se muestran con la clave.
  for (const [fieldKey, rawValue] of Object.entries(sheet.extraValues)) {
    if (renderedKeys.has(fieldKey)) {
      continue;
    }
    rows.push({
      id: fieldKey,
      label: fieldKey,
      value: formatExtraValue('TEXT', rawValue),
    });
  }

  return rows;
}

export function detailSheetReport(
  sheet: TechnicalSheet,
  extraFields: { label: string; value: string }[],
  definitions: SheetReportFieldDefinition[],
): SheetReport {
  const fields: ReportValue[][] = [
    ['Código', sheet.code],
    ['Equipo o modelo', sheet.title],
    ['Departamento', `${sheet.department.code} - ${sheet.department.name}`],
    ['Solicitante', sheet.assignedTo],
    ['Ubicación', sheet.location],
    ['Estado', statusLabel(sheet.status, !!sheet.maintenance)],
    ['Registro (hora de Bolivia)', new Date(sheet.createdAt)],
    ['Actualización (hora de Bolivia)', new Date(sheet.updatedAt)],
  ];

  const closure = sheet.status === 'ARCHIVED' && sheet.maintenance
    ? sheet.history?.find((event) => event.action === 'CLOSED' ||
      (event.action === 'CREATED' && event.changes.status?.after === 'ARCHIVED')) : undefined;
  if (closure) fields.push(['Cierre real (hora de Bolivia)', new Date(closure.createdAt)]);

  if (sheet.notes) {
    fields.push([sheet.maintenance ? 'Problema reportado por el solicitante' : 'Notas', sheet.notes]);
  }
  if (sheet.scheduleActivity) {
    const activity = sheet.scheduleActivity;
    fields.push(
      ['Actividad del cronograma', `${activity.code} · ${activity.site}`],
      ['Área o equipo programado', activity.title],
      ['Inicio planificado', activity.plannedStart],
      ['Fin planificado', activity.plannedEnd],
    );
  }
  if (sheet.maintenance) {
    const maintenance = sheet.maintenance;
    for (const field of Object.keys(MAINTENANCE_FIELDS) as (keyof Maintenance)[]) {
      const value = maintenance[field];
      if (value != null && value !== '') {
        fields.push([MAINTENANCE_FIELDS[field], describeMaintenanceValue(field, value) ?? String(value)]);
      }
    }
  }
  for (const { label, value } of extraFields) fields.push([label, value]);

  const labels = historyFieldLabels(definitions);
  const historyRows = (sheet.history ?? []).flatMap((event): ReportValue[][] => {
    const eventCells = [new Date(event.createdAt), HISTORY_ACTION_LABELS[event.action], event.author ?? ''];
    const changes = Object.entries(event.changes);
    if (!changes.length) return [[...eventCells, event.note ?? '', '', '', '']];
    return changes.map(([key, change], index) => [
      ...eventCells, index === 0 ? event.note ?? '' : '',
      labels[key] ?? key.replace(/^extraValues\./, ''),
      formatHistoryValue(key, change.before, !!sheet.maintenance),
      formatHistoryValue(key, change.after, !!sheet.maintenance),
    ]);
  });
  return {
    title: `Ficha técnica ${sheet.code}`,
    filename: `ficha-${sheet.code}`,
    landscape: false,
    tables: [
      { name: 'Ficha', columns: [{ label: 'Campo', excelWidth: 38 }, { label: 'Valor', excelWidth: 70 }], rows: fields },
      ...(historyRows.length ? [{
        name: 'Bitácora',
        columns: [
          { label: 'Fecha y hora (Bolivia)', excelWidth: 26 },
          { label: 'Movimiento', excelWidth: 25 },
          { label: 'Cuenta', excelWidth: 18 },
          { label: 'Nota', excelWidth: 42 },
          { label: 'Campo', excelWidth: 32 },
          { label: 'Antes', excelWidth: 42 },
          { label: 'Después', excelWidth: 42 },
        ],
        rows: historyRows,
      }] : []),
    ],
  };
}
