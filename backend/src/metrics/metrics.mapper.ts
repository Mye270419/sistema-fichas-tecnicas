import { Department, TechnicalSheetStatus } from '@prisma/client';

export interface DepartmentMetricResponse {
  department: {
    id: string;
    code: string;
    name: string;
  };
  totalSheets: number;
  activeSheets: number;
  inReviewSheets: number;
  archivedSheets: number;
}

export interface SheetStatusCount {
  departmentId: string;
  status: TechnicalSheetStatus;
  count: number;
}

const EMPTY_STATUS_COUNT = 0;

function countByStatus(
  counts: SheetStatusCount[],
  departmentId: string,
  status: TechnicalSheetStatus,
): number {
  const entry = counts.find(
    (item) => item.departmentId === departmentId && item.status === status,
  );
  return entry?.count ?? EMPTY_STATUS_COUNT;
}

/**
 * Combina departamentos con los conteos agrupados por estado.
 * Función pura: fácil de probar con datos de ejemplo.
 */
export function buildDepartmentMetrics(
  departments: Department[],
  counts: SheetStatusCount[],
): DepartmentMetricResponse[] {
  return departments.map((department) => {
    const activeSheets = countByStatus(counts, department.id, TechnicalSheetStatus.ACTIVE);
    const inReviewSheets = countByStatus(
      counts,
      department.id,
      TechnicalSheetStatus.IN_REVIEW,
    );
    const archivedSheets = countByStatus(
      counts,
      department.id,
      TechnicalSheetStatus.ARCHIVED,
    );

    return {
      department: {
        id: department.id,
        code: department.code,
        name: department.name,
      },
      totalSheets: activeSheets + inReviewSheets + archivedSheets,
      activeSheets,
      inReviewSheets,
      archivedSheets,
    };
  });
}
