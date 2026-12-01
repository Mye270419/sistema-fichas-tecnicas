import { Department, TechnicalSheet } from '@prisma/client';
import { ExtraValues } from './helpers/extra-values.validator';
import { toJsonRecord } from './helpers/extra-values.merger';

export interface DepartmentSummary {
  id: string;
  code: string;
  name: string;
}

export interface TechnicalSheetResponse {
  id: string;
  code: string;
  departmentId: string;
  department: DepartmentSummary;
  title: string;
  assignedTo: string;
  location: string;
  status: TechnicalSheet['status'];
  notes: string | null;
  extraValues: ExtraValues;
  createdAt: Date;
  updatedAt: Date;
}

export type TechnicalSheetWithDepartment = TechnicalSheet & {
  department: Department;
};

/** Mapea una ficha técnica (con departamento incluido) al contrato de la API. */
export function toTechnicalSheetResponse(
  sheet: TechnicalSheetWithDepartment,
): TechnicalSheetResponse {
  return {
    id: sheet.id,
    code: sheet.code,
    departmentId: sheet.departmentId,
    department: {
      id: sheet.department.id,
      code: sheet.department.code,
      name: sheet.department.name,
    },
    title: sheet.title,
    assignedTo: sheet.assignedTo,
    location: sheet.location,
    status: sheet.status,
    notes: sheet.notes,
    extraValues: toJsonRecord(sheet.extraValues),
    createdAt: sheet.createdAt,
    updatedAt: sheet.updatedAt,
  };
}
