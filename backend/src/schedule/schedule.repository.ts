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
