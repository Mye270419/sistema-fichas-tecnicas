import { Injectable } from '@nestjs/common';
import { Prisma, TechnicalSheetStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { type GanttActivityInput } from './gantt-workbook';
import { ACTIVITY_SELECT } from './schedule.mapper';

const SCHEDULE_ORDER = [{ importedAt: 'desc' }, { id: 'desc' }] satisfies Prisma.MaintenanceScheduleOrderByWithRelationInput[];

@Injectable()
export class ScheduleRepository {
  constructor(private readonly prisma: PrismaService) {}

  async current(scheduleId?: string) {
    return this.prisma.maintenanceSchedule.findFirst({
      where: scheduleId ? { id: scheduleId } : undefined,
      orderBy: SCHEDULE_ORDER,
      select: {
        id: true, filename: true, importedAt: true, importedBy: true, sourceHash: true,
        activities: { orderBy: { position: 'asc' }, select: ACTIVITY_SELECT },
      },
    });
  }

  countSheets(scheduleId: string) {
    const where: Prisma.TechnicalSheetWhereInput = { deletedAt: null, scheduleActivity: { scheduleId } };
    return Promise.all([
      this.prisma.technicalSheet.groupBy({ by: ['scheduleActivityId'], where, _count: { _all: true } }),
      this.prisma.technicalSheet.groupBy({
        by: ['scheduleActivityId'],
        where: { ...where, status: TechnicalSheetStatus.ARCHIVED, maintenance: { not: Prisma.AnyNull } },
        _count: { _all: true },
      }),
    ]);
  }

  computerProgress(scheduleId: string) {
    return this.prisma.$queryRaw<{ date: string; registered: number; completed: number }[]>`
      WITH linked_computers AS (
        SELECT s.id, s.status, s."createdAt"
        FROM technical_sheets s
        JOIN maintenance_schedule_activities a ON a.id = s."scheduleActivityId"
        WHERE a."scheduleId" = ${scheduleId} AND s."deletedAt" IS NULL
          AND s.maintenance->>'equipmentType' IN ('DESKTOP', 'LAPTOP', 'MAC')
      ), milestones AS (
        SELECT "createdAt" AS instant, 1 AS registered, 0 AS completed FROM linked_computers
        UNION ALL
        SELECT closure."createdAt", 0, 1
        FROM linked_computers s
        JOIN LATERAL (
          SELECT e."createdAt"
          FROM technical_sheet_events e
          WHERE e."sheetId" = s.id AND e."createdAt" >= s."createdAt"
            AND (e.action = 'CLOSED' OR (e.action = 'CREATED' AND e.changes->'status'->>'after' = 'ARCHIVED'))
          ORDER BY e.revision DESC
          LIMIT 1
        ) closure ON s.status = 'ARCHIVED'
      )
      SELECT ((instant AT TIME ZONE 'UTC' AT TIME ZONE 'America/La_Paz')::date)::text AS date,
             SUM(registered)::int AS registered,
             SUM(completed)::int AS completed
      FROM milestones
      GROUP BY 1
      ORDER BY 1 DESC
    `;
  }

  async import(filename: string, sourceHash: string, workbook: Buffer, importedBy: string, activities: GanttActivityInput[]) {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(80713)`;
      const current = await transaction.maintenanceSchedule.findFirst({ orderBy: SCHEDULE_ORDER, select: { id: true, sourceHash: true } });
      if (current?.sourceHash === sourceHash) return current.id;
      const created = await transaction.maintenanceSchedule.create({
        data: { filename, sourceHash, workbook: new Uint8Array(workbook), importedBy, activities: { create: activities } },
        select: { id: true },
      });
      return created.id;
    });
  }

  workbook(scheduleId?: string) {
    const select = {
      workbook: true,
      sourceHash: true,
      activities: { orderBy: { position: 'asc' }, select: ACTIVITY_SELECT },
    } satisfies Prisma.MaintenanceScheduleSelect;
    return scheduleId
      ? this.prisma.maintenanceSchedule.findUnique({ where: { id: scheduleId }, select })
      : this.prisma.maintenanceSchedule.findFirst({ orderBy: SCHEDULE_ORDER, select });
  }

  exportSheets(where: Prisma.TechnicalSheetWhereInput) {
    return this.prisma.technicalSheet.findMany({
      where: { ...where, deletedAt: null },
      include: {
        department: true,
        scheduleActivity: { select: ACTIVITY_SELECT },
        history: { orderBy: { revision: 'desc' } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  fieldDefinitions(departmentIds: string[]) {
    return this.prisma.departmentFieldDefinition.findMany({
      where: { departmentId: { in: departmentIds } },
      orderBy: [{ displayOrder: 'asc' }, { fieldKey: 'asc' }],
      select: { id: true, departmentId: true, fieldKey: true, fieldType: true, label: true },
    });
  }
}

export type ScheduleExportSheet = Awaited<ReturnType<ScheduleRepository['exportSheets']>>[number];
