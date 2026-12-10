import { Injectable } from '@nestjs/common';
import { Prisma, TechnicalSheetEventAction } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { nextSheetCode } from './helpers/sheet-code.generator';
import { TechnicalSheetWithDepartment } from './technical-sheets.mapper';
import { ACTIVITY_SELECT } from '../schedule/schedule.mapper';

const SHEET_INCLUDE = { department: true, scheduleActivity: { select: ACTIVITY_SELECT } } as const;
const SHEET_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] satisfies Prisma.TechnicalSheetOrderByWithRelationInput[];
const DETAIL_INCLUDE = {
  ...SHEET_INCLUDE,
  history: { orderBy: { revision: 'desc' } },
} satisfies Prisma.TechnicalSheetInclude;

@Injectable()
export class TechnicalSheetsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    where: Prisma.TechnicalSheetWhereInput,
    page: number,
    limit: number,
  ): Promise<{ items: TechnicalSheetWithDepartment[]; total: number }> {
    const [items, total] = await Promise.all([
      this.prisma.technicalSheet.findMany({
        where,
        include: SHEET_INCLUDE,
        orderBy: SHEET_ORDER,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.technicalSheet.count({ where }),
    ]);

    return { items, total };
  }

  async findForExport(where: Prisma.TechnicalSheetWhereInput) {
    const items = await this.prisma.technicalSheet.findMany({
      where,
      orderBy: SHEET_ORDER,
      select: {
        code: true,
        title: true,
        department: { select: { code: true, name: true } },
        assignedTo: true,
        location: true,
        status: true,
        maintenance: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return items.map(({ maintenance, ...sheet }) => ({ ...sheet, hasMaintenance: maintenance !== null }));
  }

  findById(id: string) {
    return this.prisma.technicalSheet.findUnique({
      where: { id, deletedAt: null },
      include: DETAIL_INCLUDE,
    });
  }

  findScheduleActivity(id: string) {
    return this.prisma.maintenanceScheduleActivity.findUnique({ where: { id }, select: ACTIVITY_SELECT });
  }

  create(
    departmentCode: string,
    customCode: string | undefined,
    data: Omit<Prisma.TechnicalSheetCreateInput, 'code'>,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const prefix = customCode?.split('-')[0] ?? departmentCode;
      // El bloqueo se mantiene hasta que la ficha y su evento sean persistidos.
      await transaction.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(80712, hashtext(${prefix}))`;

      let code = customCode;
      if (!code) {
        const [latest] = await transaction.$queryRaw<{ code: string }[]>`
          SELECT "code" FROM "technical_sheets"
          WHERE "code" LIKE ${prefix + '-%'} AND "code" ~ '^[A-Z0-9]{2,10}-[0-9]+$'
          ORDER BY split_part("code", '-', 2)::numeric DESC
          LIMIT 1
        `;
        code = nextSheetCode(departmentCode, latest?.code ?? null);
      }

      return transaction.technicalSheet.create({
        data: { ...data, code },
        include: DETAIL_INCLUDE,
      });
    });
  }

  update(id: string, revision: number, data: Prisma.TechnicalSheetUpdateInput) {
    return this.prisma.technicalSheet.update({
      where: { id, revision, deletedAt: null },
      data,
      include: DETAIL_INCLUDE,
    });
  }

  async markDeleted(id: string, author: string): Promise<void> {
    const deletedAt = new Date();
    await this.prisma.$transaction(async (transaction) => {
      const { revision } = await transaction.technicalSheet.update({
        where: { id, deletedAt: null },
        data: { deletedAt, revision: { increment: 1 } },
        select: { revision: true },
      });
      await transaction.technicalSheetEvent.create({
        data: {
          sheetId: id,
          revision,
          action: TechnicalSheetEventAction.DELETED,
          author,
          changes: {},
          createdAt: deletedAt,
        },
      });
    });
  }
}
