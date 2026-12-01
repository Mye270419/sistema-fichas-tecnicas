import { Injectable } from '@nestjs/common';
import { Department } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DepartmentWhereInput } from './departments.mapper';

@Injectable()
export class DepartmentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(where: DepartmentWhereInput): Promise<Department[]> {
    return this.prisma.department.findMany({
      where,
      orderBy: [{ code: 'asc' }],
    });
  }

  async findById(id: string): Promise<Department | null> {
    return this.prisma.department.findUnique({ where: { id } });
  }

  async findByCode(code: string): Promise<Department | null> {
    return this.prisma.department.findUnique({ where: { code } });
  }

  async countRelatedSheets(departmentId: string): Promise<number> {
    return this.prisma.technicalSheet.count({ where: { departmentId } });
  }

  async create(data: {
    code: string;
    name: string;
    description?: string;
    isActive: boolean;
  }): Promise<Department> {
    return this.prisma.department.create({ data });
  }

  async update(
    id: string,
    data: { name?: string; description?: string | null; isActive?: boolean },
  ): Promise<Department> {
    return this.prisma.department.update({ where: { id }, data });
  }

  async delete(id: string): Promise<Department> {
    return this.prisma.department.delete({ where: { id } });
  }
}
