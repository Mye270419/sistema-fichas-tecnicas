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
  createdAt: string;
  updatedAt: string;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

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
  title: string;
  assignedTo: string;
  location: string;
  status?: TechnicalSheetStatus;
  notes?: string;
  extraValues?: ExtraValues;
}

export interface UpdateTechnicalSheetInput {
  title?: string;
  assignedTo?: string;
  location?: string;
  status?: TechnicalSheetStatus;
  notes?: string;
  extraValues?: ExtraValues;
}

export interface TechnicalSheetFilters {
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
