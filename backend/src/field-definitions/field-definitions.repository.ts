import { Injectable } from '@nestjs/common';
import { DepartmentFieldDefinition, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { FieldDefinitionWhereInput } from './field-definitions.mapper';
@Injectable()
export class FieldDefinitionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(where: FieldDefinitionWhereInput): Promise<DepartmentFieldDefinition[]> {
    return this.prisma.departmentFieldDefinition.findMany({
      where,
      orderBy: { displayOrder: 'asc' },
    });
  }

  async findById(id: string): Promise<DepartmentFieldDefinition | null> {
    return this.prisma.departmentFieldDefinition.findUnique({ where: { id } });
  }

  async findMaxDisplayOrder(departmentId: string): Promise<number> {
    const result = await this.prisma.departmentFieldDefinition.aggregate({
      where: { departmentId },
      _max: { displayOrder: true },
    });
    return result._max.displayOrder ?? 0;
  }

  async create(
    data: Prisma.DepartmentFieldDefinitionUncheckedCreateInput,
  ): Promise<DepartmentFieldDefinition> {
    return this.prisma.departmentFieldDefinition.create({ data });
  }

  async update(
    id: string,
    data: Prisma.DepartmentFieldDefinitionUpdateInput,
  ): Promise<DepartmentFieldDefinition> {
    return this.prisma.departmentFieldDefinition.update({ where: { id }, data });
  }

  async delete(id: string): Promise<DepartmentFieldDefinition> {
    return this.prisma.departmentFieldDefinition.delete({ where: { id } });
  }
}
