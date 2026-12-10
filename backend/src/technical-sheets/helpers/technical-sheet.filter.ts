import { Prisma, TechnicalSheetStatus } from '@prisma/client';

export interface TechnicalSheetFilters {
  departmentId?: string;
  scheduleActivityId?: string;
  status?: TechnicalSheetStatus;
  search?: string;
}

/**
 * Constructor puro del `where` de Prisma para el listado de fichas.
 * La búsqueda cubre código, título, responsable y ubicación.
 */
export function buildTechnicalSheetWhere(
  filters: TechnicalSheetFilters,
): Prisma.TechnicalSheetWhereInput {
  const where: Prisma.TechnicalSheetWhereInput = { deletedAt: null, scheduleActivityId: filters.scheduleActivityId };

  if (filters.departmentId) {
    where.departmentId = filters.departmentId;
  }

  if (filters.status) {
    where.status = filters.status;
  }

  const term = filters.search?.trim();
  if (term && term.length > 0) {
    where.OR = [
      { code: { contains: term, mode: 'insensitive' } },
      { title: { contains: term, mode: 'insensitive' } },
      { assignedTo: { contains: term, mode: 'insensitive' } },
      { location: { contains: term, mode: 'insensitive' } },
      { maintenance: { path: ['serialNumber'], string_contains: term, mode: 'insensitive' } },
      { maintenance: { path: ['assetCode'], string_contains: term, mode: 'insensitive' } },
    ];
  }

  return where;
}
