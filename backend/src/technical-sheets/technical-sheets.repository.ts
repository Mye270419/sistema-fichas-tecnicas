import { Injectable } from '@nestjs/common';
import { Prisma, TechnicalSheet } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TechnicalSheetWithDepartment } from './technical-sheets.mapper';

const DEPARTMENT_INCLUDE = { department: true } as const;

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
        include: DEPARTMENT_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.technicalSheet.count({ where }),
    ]);

    return { items, total };
  }

  async findById(id: string): Promise<TechnicalSheetWithDepartment | null> {
    return this.prisma.technicalSheet.findUnique({
      where: { id },
      include: DEPARTMENT_INCLUDE,
    });
  }

  async findByCode(code: string): Promise<TechnicalSheet | null> {
    return this.prisma.technicalSheet.findUnique({ where: { code } });
  }

  /**
   * Devuelve el último código emitido para un departamento
   * (orden lexicográfico válido gracias al relleno de ceros).
   */
  async findLastCodeForDepartment(departmentCode: string): Promise<string | null> {
    const lastSheet = await this.prisma.technicalSheet.findFirst({
      where: { code: { startsWith: `${departmentCode}-` } },
      orderBy: { code: 'desc' },
      select: { code: true },
    });
    return lastSheet?.code ?? null;
  }

  async create(
    data: Prisma.TechnicalSheetCreateInput,
  ): Promise<TechnicalSheetWithDepartment> {
    return this.prisma.technicalSheet.create({
      data,
      include: DEPARTMENT_INCLUDE,
    });
  }

  async update(
    id: string,
    data: Prisma.TechnicalSheetUpdateInput,
  ): Promise<TechnicalSheetWithDepartment> {
    return this.prisma.technicalSheet.update({
      where: { id },
      data,
      include: DEPARTMENT_INCLUDE,
    });
  }

  async delete(id: string): Promise<TechnicalSheet> {
    return this.prisma.technicalSheet.delete({ where: { id } });
  }
}
