import { BadRequestException } from '@nestjs/common';
import { Prisma, TechnicalSheet, TechnicalSheetStatus } from '@prisma/client';
import { isDeepStrictEqual } from 'node:util';
import { MaintenanceDto } from '../dto/maintenance.dto';

export function buildMaintenance(
  dto: MaintenanceDto,
  status: TechnicalSheetStatus,
  reportedProblem: string | null | undefined,
): Prisma.JsonObject {
  if (!reportedProblem?.trim()) {
    throw new BadRequestException('Registre el problema reportado por quien solicitó soporte.');
  }
  if (dto.backupStatus === 'DONE') {
    if (!dto.backupName || !dto.backupSize || !/^\d+(?:[.,]\d+)?\s*(?:B|KB|MB|GB|TB|KiB|MiB|GiB|TiB)$/i.test(dto.backupSize)) {
      throw new BadRequestException('Indique el nombre y el tamaño del respaldo realizado (por ejemplo, 2,5 GB).');
    }
  }
  if (status === TechnicalSheetStatus.ARCHIVED) {
    if (dto.backupStatus === 'PENDING') {
      throw new BadRequestException('Confirme el estado del respaldo antes de cerrar la ficha.');
    }
    if (!dto.resolution?.trim()) {
      throw new BadRequestException('Describa qué se hizo y cómo se resolvió el problema antes de cerrar.');
    }
  }

  const maintenance = { ...dto };
  if (maintenance.backupStatus !== 'DONE') {
    delete maintenance.backupName;
    delete maintenance.backupSize;
  }
  return Object.fromEntries(
    Object.entries(maintenance).filter(([, value]) => value != null && value !== ''),
  );
}

const GENERAL_FIELDS = ['title', 'assignedTo', 'location', 'status', 'notes'] as const;
type AuditedFields = Partial<Pick<TechnicalSheet, typeof GENERAL_FIELDS[number] | 'maintenance' | 'extraValues'>>;

function jsonObject(value?: Prisma.JsonValue): Prisma.JsonObject {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

export function sheetChanges(before: AuditedFields, after: AuditedFields): Prisma.InputJsonObject {
  const changes: Record<string, Prisma.InputJsonObject> = {};
  for (const section of ['maintenance', 'extraValues'] as const) {
    const previous = new Map(Object.entries(jsonObject(before[section])));
    const next = new Map(Object.entries(jsonObject(after[section])));
    for (const key of new Set([...previous.keys(), ...next.keys()])) {
      const oldValue = previous.get(key) ?? null;
      const newValue = next.get(key) ?? null;
      if (!isDeepStrictEqual(oldValue, newValue)) {
        changes[`${section}.${key}`] = { before: oldValue, after: newValue };
      }
    }
  }
  for (const key of GENERAL_FIELDS) {
    const oldValue = before[key] ?? null;
    const newValue = after[key] ?? null;
    if (!isDeepStrictEqual(oldValue, newValue)) {
      changes[key] = { before: oldValue, after: newValue };
    }
  }
  return changes;
}
