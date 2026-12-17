import { Prisma, TechnicalSheetEventAction, TechnicalSheetStatus } from '@prisma/client';
import type { GanttExportTable } from './gantt-workbook';
import type { ScheduleExportSheet } from './schedule.repository';

const FIELDS = [
  ['Código de ficha', 22], ['ID actividad Gantt', 23], ['Fase / sede', 26],
  ['Actividad / áreas y equipos programados', 60], ['Modalidad', 17],
  ['Inicio planificado', 21], ['Fin planificado', 21], ['Registro de ficha (Bolivia)', 27],
  ['Última actualización (Bolivia)', 30], ['Cierre real (Bolivia)', 25],
  ['Estado', 18], ['Tipo de equipo', 20], ['Equipo o modelo', 27], ['Marca', 18],
  ['Serie', 19], ['Código de inventario', 23], ['Solicitante', 23], ['Ubicación', 25],
  ['Procesador', 22], ['Memoria RAM', 20], ['Almacenamiento interno', 36],
  ['Pantalla', 22], ['Teclado', 22], ['Impresoras vinculadas', 36], ['Periféricos recibidos', 36],
  ['Problema reportado', 45], ['Estado del respaldo', 23], ['Nombre del respaldo', 28],
  ['Tamaño del respaldo', 23], ['Archivos a conservar', 36], ['Trabajo realizado y resultado', 50],
  ['Programas instalados', 27], ['Equipo restablecido', 22],
  ['Departamento', 25], ['Campos del departamento', 45],
] as const;

const LOG_FIELDS = [
  ['Código de ficha', 22], ['ID actividad Gantt', 23], ['Fecha y hora (Bolivia)', 26],
  ['Movimiento', 22], ['Cuenta', 22], ['Campo', 24], ['Antes', 28], ['Después', 28], ['Nota', 45],
] as const;

const EQUIPMENT: Record<string, string> = {
  DESKTOP: 'PC de escritorio', LAPTOP: 'Laptop', MAC: 'Mac', PRINTER: 'Impresora', PERIPHERAL: 'Periférico', OTHER: 'Otro equipo',
};
const BACKUPS: Record<string, string> = {
  PENDING: 'Por confirmar', DONE: 'Realizado', NOT_DONE: 'No realizado', NOT_APPLICABLE: 'No aplica',
};
const STATUS: Record<TechnicalSheetStatus, [string, string]> = {
  ACTIVE: ['Activa', 'Recibida'], IN_REVIEW: ['En revisión', 'En mantenimiento'], ARCHIVED: ['Archivada', 'Cerrada'],
};
const MOVEMENT: Record<TechnicalSheetEventAction, string> = {
  CREATED: 'Ficha registrada', UPDATED: 'Ficha actualizada', RECORDED: 'Nota registrada', CLOSED: 'Ficha cerrada',
  PREEXISTING: 'Ficha incorporada a la bitácora', DELETED: 'Ficha eliminada',
};
const FIELD_LABELS: Record<string, string> = {
  title: 'Equipo o modelo', assignedTo: 'Solicitante', location: 'Ubicación', status: 'Estado', notes: 'Problema reportado / notas',
  scheduleActivity: 'Actividad del cronograma', 'maintenance.equipmentType': 'Tipo de equipo',
  'maintenance.brand': 'Marca', 'maintenance.serialNumber': 'Serie', 'maintenance.assetCode': 'Código de inventario',
  'maintenance.processor': 'Procesador', 'maintenance.ram': 'Memoria RAM',
  'maintenance.internalStorage': 'Almacenamiento interno', 'maintenance.screen': 'Pantalla',
  'maintenance.keyboard': 'Teclado', 'maintenance.linkedPrinters': 'Impresoras vinculadas',
  'maintenance.peripherals': 'Periféricos recibidos', 'maintenance.backupStatus': 'Estado del respaldo',
  'maintenance.backupName': 'Nombre del respaldo', 'maintenance.backupSize': 'Tamaño del respaldo',
  'maintenance.filesToKeep': 'Archivos a conservar', 'maintenance.resolution': 'Trabajo realizado y resultado',
  'maintenance.installedPrograms': 'Programas instalados', 'maintenance.restored': 'Equipo restablecido',
};

function jsonObject(value?: Prisma.JsonValue): Prisma.JsonObject {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function text(value?: Prisma.JsonValue): string | null {
  if (value == null) return null;
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function label(values: Record<string, string>, value?: Prisma.JsonValue): string | null {
  return typeof value === 'string' ? values[value] ?? value : text(value);
}

function formatChange(field: string, value: Prisma.JsonValue | undefined, structured: boolean): string | null {
  if (field === 'maintenance.equipmentType') return label(EQUIPMENT, value);
  if (field === 'maintenance.backupStatus') return label(BACKUPS, value);
  if (field === 'status' && typeof value === 'string') return STATUS[value as TechnicalSheetStatus]?.[structured ? 1 : 0] ?? value;
  if (field === 'scheduleActivity') {
    const item = jsonObject(value);
    return typeof item.code === 'string' ? `${item.code} · ${item.site}` : 'Fuera de cronograma';
  }
  return text(value);
}

export function buildGanttExport(sheets: ScheduleExportSheet[]): [GanttExportTable, GanttExportTable] {
  const entries: GanttExportTable['rows'] = [];
  const history: GanttExportTable['rows'] = [];
  for (const sheet of sheets) {
    const schedule = sheet.scheduleActivity;
    const details = jsonObject(sheet.maintenance);
    const closure = sheet.status === 'ARCHIVED' && sheet.maintenance
      ? sheet.history.find((entry) => entry.action === 'CLOSED' ||
        (entry.action === 'CREATED' && jsonObject(jsonObject(entry.changes).status).after === 'ARCHIVED'))?.createdAt ?? null
      : null;
    entries.push([
      sheet.code, schedule?.code ?? 'Fuera de cronograma', schedule?.site ?? null, schedule?.title ?? null,
      schedule?.modality ?? null, schedule ? { date: schedule.plannedStart } : null,
      schedule ? { date: schedule.plannedEnd } : null, sheet.createdAt, sheet.updatedAt, closure,
      STATUS[sheet.status][sheet.maintenance ? 1 : 0], label(EQUIPMENT, details.equipmentType), sheet.title, text(details.brand),
      text(details.serialNumber), text(details.assetCode), sheet.assignedTo, sheet.location,
      text(details.processor), text(details.ram), text(details.internalStorage), text(details.screen),
      text(details.keyboard), text(details.linkedPrinters), text(details.peripherals), sheet.notes,
      label(BACKUPS, details.backupStatus), text(details.backupName), text(details.backupSize), text(details.filesToKeep),
      text(details.resolution), text(details.installedPrograms), text(details.restored),
      `${sheet.department.code} - ${sheet.department.name}`,
      Object.entries(jsonObject(sheet.extraValues)).map(([key, value]) => `${key}: ${text(value) ?? '—'}`).join('\n') || null,
    ]);

    let activityCode = schedule?.code ?? 'Fuera de cronograma';
    for (const event of sheet.history) {
      const changes = jsonObject(event.changes);
      const common = [sheet.code, activityCode, event.createdAt, MOVEMENT[event.action], event.author];
      const changedFields = Object.entries(changes);
      if (!changedFields.length) history.push([...common, null, null, null, event.note]);
      changedFields.forEach(([field, change], index) => {
        const { before, after } = jsonObject(change);
        history.push([
          ...common, FIELD_LABELS[field] ?? field.replace(/^extraValues\./, ''),
          formatChange(field, before, !!sheet.maintenance), formatChange(field, after, !!sheet.maintenance),
          index === 0 ? event.note : null,
        ]);
      });
      if (changes.scheduleActivity) {
        const previous = jsonObject(jsonObject(changes.scheduleActivity).before);
        activityCode = typeof previous.code === 'string' ? previous.code : 'Fuera de cronograma';
      }
    }
  }
  return [
    { title: 'FICHAS TÉCNICAS DE MANTENIMIENTO', columns: FIELDS.map(([label, width]) => ({ label, width })), rows: entries },
    { title: 'BITÁCORA DE FICHAS TÉCNICAS', columns: LOG_FIELDS.map(([label, width]) => ({ label, width })), rows: history },
  ];
}
