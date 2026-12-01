import { Department, Prisma } from '@prisma/client';

export interface DepartmentResponse {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type DepartmentWithRelations = Department & {
  _count?: { technicalSheets: number; fieldDefinitions: number };
};

/** Mapea un registro de Prisma al contrato público de la API. */
export function toDepartmentResponse(department: Department): DepartmentResponse {
  return {
    id: department.id,
    code: department.code,
    name: department.name,
    description: department.description,
    isActive: department.isActive,
    createdAt: department.createdAt,
    updatedAt: department.updatedAt,
  };
}

export type DepartmentWhereInput = Prisma.DepartmentWhereInput;

/** Constructor de filtros de búsqueda para departamentos (función pura). */
export function buildDepartmentWhere(
  search?: string,
  isActive?: boolean,
): DepartmentWhereInput {
  const where: DepartmentWhereInput = {};

  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  if (search && search.trim().length > 0) {
    const term = search.trim();
    where.OR = [
      { code: { contains: term, mode: 'insensitive' } },
      { name: { contains: term, mode: 'insensitive' } },
      { description: { contains: term, mode: 'insensitive' } },
    ];
  }

  return where;
}
