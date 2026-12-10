import { Department, Prisma, TechnicalSheet, TechnicalSheetEvent } from '@prisma/client';
import { ExtraValues } from './helpers/extra-values.validator';
import { toJsonRecord } from './helpers/extra-values.merger';
import { toScheduleActivity, type ActivityRow } from '../schedule/schedule.mapper';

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
  maintenance: Prisma.JsonValue;
  revision: number;
  history?: Omit<TechnicalSheetEvent, 'sheetId'>[];
  scheduleActivity: ReturnType<typeof toScheduleActivity> | null;
  createdAt: Date;
  updatedAt: Date;
}

export type TechnicalSheetWithDepartment = TechnicalSheet & {
  department: Department;
  scheduleActivity: ActivityRow | null;
  history?: TechnicalSheetEvent[];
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
    maintenance: sheet.maintenance,
    revision: sheet.revision,
    history: sheet.history?.map(({ sheetId: _sheetId, ...event }) => event),
    scheduleActivity: sheet.scheduleActivity ? toScheduleActivity(sheet.scheduleActivity) : null,
    createdAt: sheet.createdAt,
    updatedAt: sheet.updatedAt,
  };
}
