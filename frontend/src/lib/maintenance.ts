import type { BackupStatus, EquipmentType, Maintenance, TechnicalSheetStatus } from './types';

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  DESKTOP: 'PC de escritorio',
  LAPTOP: 'Laptop',
  MAC: 'Mac (MacBook o escritorio)',
  PRINTER: 'Impresora',
  PERIPHERAL: 'Periférico',
  OTHER: 'Otro equipo',
};

export const BACKUP_LABELS: Record<BackupStatus, string> = {
  PENDING: 'Por confirmar',
  DONE: 'Realizado',
  NOT_DONE: 'No realizado',
  NOT_APPLICABLE: 'No aplica',
};

export const MAINTENANCE_FIELDS = {
  equipmentType: 'Tipo de equipo',
  brand: 'Marca',
  serialNumber: 'Número de serie',
  assetCode: 'Código de inventario',
  processor: 'Procesador',
  ram: 'Memoria RAM',
  internalStorage: 'Almacenamiento interno',
  screen: 'Pantalla',
  keyboard: 'Teclado',
  linkedPrinters: 'Impresoras vinculadas',
  peripherals: 'Periféricos y accesorios recibidos',
  backupStatus: 'Estado del respaldo',
  backupName: 'Nombre del respaldo',
  backupSize: 'Tamaño del respaldo',
  filesToKeep: 'Archivos a conservar',
  resolution: 'Diagnóstico, trabajo realizado y resultado',
  installedPrograms: 'Programas instalados',
  restored: 'Equipo restablecido',
} satisfies Record<keyof Maintenance, string>;

export const MAINTENANCE_STATUS_LABELS: Record<TechnicalSheetStatus, string> = {
  ACTIVE: 'Recibida',
  IN_REVIEW: 'En mantenimiento',
  ARCHIVED: 'Cerrada',
};

export function describeMaintenanceValue(field: string, value: unknown): string | undefined {
  switch (field) {
    case 'equipmentType':
      return EQUIPMENT_LABELS[value as EquipmentType];
    case 'backupStatus':
      return BACKUP_LABELS[value as BackupStatus];
    case 'restored':
      return typeof value === 'boolean' ? (value ? 'Sí' : 'No') : undefined;
    default:
      return undefined;
  }
}
