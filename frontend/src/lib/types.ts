// ---------------------------------------------------------------------------
// Contratos de datos compartidos entre el frontend y la API REST.
// Tipos espejo de las respuestas del backend (NestJS + Prisma).
// ---------------------------------------------------------------------------

export type DepartmentFieldType =
  | 'TEXT'
  | 'NUMBER'
  | 'DATE'
  | 'BOOLEAN'
  | 'SELECT'
  | 'TEXTAREA';

export type TechnicalSheetStatus = 'ACTIVE' | 'IN_REVIEW' | 'ARCHIVED';

export type ExtraValues = Record<string, unknown>;

export type EquipmentType = 'DESKTOP' | 'LAPTOP' | 'MAC' | 'PRINTER' | 'PERIPHERAL' | 'OTHER';
export type BackupStatus = 'PENDING' | 'DONE' | 'NOT_DONE' | 'NOT_APPLICABLE';

export interface Maintenance {
  equipmentType: EquipmentType;
  brand?: string;
  serialNumber?: string;
  assetCode?: string;
  processor?: string;
  ram?: string;
  internalStorage?: string;
  screen?: string;
  keyboard?: string;
  linkedPrinters?: string;
  peripherals?: string;
  backupStatus: BackupStatus;
  backupName?: string;
  backupSize?: string;
  filesToKeep?: string;
  resolution?: string;
  installedPrograms?: string;
  restored?: boolean;
}

export interface SheetHistoryEvent {
  id: string;
  revision: number;
  action: 'CREATED' | 'UPDATED' | 'RECORDED' | 'CLOSED' | 'PREEXISTING' | 'DELETED';
  author: string | null;
  note: string | null;
  changes: Record<string, { before: unknown; after: unknown }>;
  createdAt: string;
}

export interface Session {
  username: string;
  expiresAt: string;
  role: 'OPERATOR' | 'SUPERVISOR';
}

export type SupervisionPeriod = '7' | '30' | '90' | 'all';

export interface SupervisionMetrics {
  departmentCode: string | null;
  departmentName: string | null;
  received: number;
  inProgress: number;
  archived: number;
  withSchedule: number;
  measuredClosures: number;
  averageClosureSeconds: number | null;
  lastActivityAt: string | null;
}

export interface SupervisionSummary {
  since: string | null;
  totals: SupervisionMetrics;
  departments: SupervisionMetrics[];
}

export interface ScheduleActivity {
  id: string;
  scheduleId: string;
  code: string;
  site: string;
  title: string;
  modality: string;
  plannedStart: string;
  plannedEnd: string;
}

export interface MaintenanceSchedule {
  id: string;
  filename: string;
  importedAt: string;
  importedBy: string;
  activities: (ScheduleActivity & { total: number; closed: number })[];
  computerProgress: { date: string; registered: number; completed: number }[];
  printLayout: GanttPrintLayout;
}

export interface GanttPrintLayout {
  period: string;
  days: number;
  computerPlan: { startsOn: string | null; dailyTarget: number; scheduledDays: number; totalTarget: number };
  columns: { month: string; label: string; width: number }[];
  rows: { code: string; site: string; title: string; modality: string; phase: number; blocks: number[] }[];
}

export interface SchedulePrintReport {
  printLayout: GanttPrintLayout;
  sheets: TechnicalSheet[];
  definitions: SheetReportFieldDefinition[];
}

export type SheetReportFieldDefinition = Pick<
  DepartmentFieldDefinition, 'id' | 'departmentId' | 'fieldKey' | 'fieldType' | 'label'
>;

export interface Department {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentFieldDefinition {
  id: string;
  departmentId: string;
  fieldKey: string;
  label: string;
  fieldType: DepartmentFieldType;
  isRequired: boolean;
  options: string[] | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentSummary {
  id: string;
  code: string;
  name: string;
}

export interface TechnicalSheet {
  id: string;
  code: string;
  departmentId: string;
  department: DepartmentSummary;
  title: string;
  assignedTo: string;
  location: string;
  status: TechnicalSheetStatus;
  notes: string | null;
  extraValues: ExtraValues;
  maintenance: Maintenance | null;
  revision: number;
  history?: SheetHistoryEvent[];
  scheduleActivity: ScheduleActivity | null;
  createdAt: string;
  updatedAt: string;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type SheetExportRow = Pick<
  TechnicalSheet,
  'code' | 'title' | 'assignedTo' | 'location' | 'status' | 'createdAt' | 'updatedAt'
> & {
  department: Pick<DepartmentSummary, 'code' | 'name'>;
  hasMaintenance: boolean;
};

export interface PaginatedResponse<T> {
  items: T[];
  meta: PageMeta;
}

export interface ErrorDetail {
  fieldKey: string;
  message: string;
}

export interface ApiErrorBody {
  statusCode: number;
  message: string;
  details?: ErrorDetail[];
  timestamp?: string;
  path?: string;
}

export interface DepartmentMetric {
  department: DepartmentSummary;
  totalSheets: number;
  activeSheets: number;
  inReviewSheets: number;
  archivedSheets: number;
}

// --- Entradas de escritura (request bodies) ---

export interface CreateDepartmentInput {
  code: string;
  name: string;
  description?: string;
  isActive?: boolean;
}

export interface UpdateDepartmentInput {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export interface CreateFieldDefinitionInput {
  fieldKey: string;
  label: string;
  fieldType: DepartmentFieldType;
  isRequired?: boolean;
  options?: string[];
  displayOrder?: number;
  isActive?: boolean;
}

export interface UpdateFieldDefinitionInput {
  label?: string;
  fieldType?: DepartmentFieldType;
  isRequired?: boolean;
  options?: string[];
  displayOrder?: number;
  isActive?: boolean;
}

export interface CreateTechnicalSheetInput {
  code?: string;
  departmentId: string;
  scheduleActivityId?: string | null;
  title: string;
  assignedTo: string;
  location: string;
  status?: TechnicalSheetStatus;
  notes?: string;
  extraValues?: ExtraValues;
  maintenance?: Maintenance;
}

export interface UpdateTechnicalSheetInput {
  scheduleActivityId?: string | null;
  title?: string;
  assignedTo?: string;
  location?: string;
  status?: TechnicalSheetStatus;
  notes?: string;
  extraValues?: ExtraValues;
  maintenance?: Maintenance;
  revision?: number;
  logNote?: string;
}

export interface TechnicalSheetFilters {
  scheduleActivityId?: string;
  departmentId?: string;
  status?: TechnicalSheetStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export interface DepartmentFilters {
  search?: string;
  isActive?: boolean;
}
