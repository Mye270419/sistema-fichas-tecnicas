import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SupervisionRepository } from './supervision.repository';
import {
  DepartmentMetricResponse,
  SheetStatusCount,
  buildDepartmentMetrics,
} from './metrics.mapper';

@Injectable()
export class MetricsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly supervision: SupervisionRepository,
  ) {}

  async getSupervision(period: '7' | '30' | '90' | 'all') {
    const since = period === 'all' ? null : new Date(Date.now() - Number(period) * 86_400_000);
    const [totals, ...departments] = await this.supervision.summarize(since);
    return { since, totals, departments };
  }

  /**
   * Métricas básicas por área: total de fichas y desglose por estado.
   * `departmentId` opcional para acotar el resultado a un área específica.
   */
  async getOverview(departmentId?: string): Promise<DepartmentMetricResponse[]> {
    const where: Prisma.DepartmentWhereInput = {
      isActive: true,
      ...(departmentId ? { id: departmentId } : {}),
    };

    const [departments, groupedCounts] = await Promise.all([
      this.prisma.department.findMany({
        where,
        orderBy: { code: 'asc' },
      }),
      this.prisma.technicalSheet.groupBy({
        by: ['departmentId', 'status'],
        where: { deletedAt: null, departmentId },
        _count: { _all: true },
      }),
    ]);

    const counts: SheetStatusCount[] = groupedCounts.map((group) => ({
      departmentId: group.departmentId,
      status: group.status,
      count: group._count._all,
    }));

    return buildDepartmentMetrics(departments, counts);
  }
}
