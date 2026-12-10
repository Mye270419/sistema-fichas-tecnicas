import type {
  CreateDepartmentInput,
  CreateFieldDefinitionInput,
  CreateTechnicalSheetInput,
  Department,
  DepartmentFilters,
  DepartmentFieldDefinition,
  DepartmentMetric,
  PaginatedResponse,
  TechnicalSheet,
  TechnicalSheetFilters,
  UpdateDepartmentInput,
  UpdateFieldDefinitionInput,
  UpdateTechnicalSheetInput,
  ApiErrorBody,
  Session,
  SupervisionPeriod,
  SupervisionSummary,
  SheetExportRow,
  MaintenanceSchedule,
  SchedulePrintReport,
} from './types';
import { ApiRequestError, extractApiErrorMessage, UNEXPECTED_ERROR_MESSAGE } from './errors';
import { clearSessionToken, readSessionToken } from './session';

const DEFAULT_API_URL = 'http://localhost:3001';
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_URL;
const CONTENT_TYPE_HEADER = 'Content-Type';
const JSON_MIME_TYPE = 'application/json';

/**
 * Construye las cabeceras válidas del request.
 * - Usa el nombre canónico `Content-Type` (un nombre como `application/json`
 *   rompe el fetch con `TypeError: Invalid name` en el navegador).
 * - Solo se envía `Content-Type` cuando hay body, para que los GET/DELETE
 *   sean requests simples y no disparen un preflight innecesario.
 */
function buildRequestHeaders(init: RequestInit): Headers {
  const headers = new Headers(init.headers);

  if (init.body !== undefined && init.body !== null) {
    headers.set(CONTENT_TYPE_HEADER, JSON_MIME_TYPE);
  }

  return headers;
}

function buildQueryString(params: Record<string, string | number | undefined>): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') {
      continue;
    }
    searchParams.append(key, String(value));
  }

  const queryString = searchParams.toString();
  return queryString.length > 0 ? `?${queryString}` : '';
}

async function parseErrorBody(response: Response): Promise<ApiErrorBody | null> {
  try {
    const body: unknown = await response.json();
    if (body !== null && typeof body === 'object') {
      return body as ApiErrorBody;
    }
    return null;
  } catch {
    return null;
  }
}

async function requestRaw(path: string, init: RequestInit = {}, authenticated = true): Promise<Response> {
  const token = authenticated ? readSessionToken() : null;
  const headers = buildRequestHeaders(init);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });

  if (!response.ok) {
    if (response.status === 401 && token && token === readSessionToken()) {
      clearSessionToken();
    }
    const errorBody = await parseErrorBody(response);
    throw new ApiRequestError(
      extractApiErrorMessage(errorBody) ?? UNEXPECTED_ERROR_MESSAGE,
      response.status,
      errorBody?.details ?? [],
    );
  }

  return response;
}

async function request<T>(path: string, init: RequestInit = {}, authenticated = true): Promise<T> {
  const response = await requestRaw(path, init, authenticated);
  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function startSession(username: string, password: string) {
  return request<Session & { token: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  }, false);
}

export function fetchSession() {
  return request<Session>('/api/auth/session');
}

export function endSession() {
  return request<void>('/api/auth/session', { method: 'DELETE' });
}

// --- Departments ---

export async function fetchDepartments(filters: DepartmentFilters = {}): Promise<Department[]> {
  const queryString = buildQueryString({
    search: filters.search,
    isActive: filters.isActive === undefined ? undefined : String(filters.isActive),
  });
  return request<Department[]>(`/api/departments${queryString}`);
}

export async function fetchDepartment(id: string): Promise<Department> {
  return request<Department>(`/api/departments/${id}`);
}

export async function createDepartment(input: CreateDepartmentInput): Promise<Department> {
  return request<Department>(`/api/departments`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateDepartment(
  id: string,
  input: UpdateDepartmentInput,
): Promise<Department> {
  return request<Department>(`/api/departments/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function deleteDepartment(id: string): Promise<void> {
  await request<void>(`/api/departments/${id}`, { method: 'DELETE' });
}

// --- Field definitions ---

export async function fetchFieldDefinitions(
  departmentId: string,
  includeInactive = false,
): Promise<DepartmentFieldDefinition[]> {
  const queryString = buildQueryString({
    includeInactive: includeInactive ? 'true' : undefined,
  });
  return request<DepartmentFieldDefinition[]>(
    `/api/departments/${departmentId}/field-definitions${queryString}`,
  );
}

export async function createFieldDefinition(
  departmentId: string,
  input: CreateFieldDefinitionInput,
): Promise<DepartmentFieldDefinition> {
  return request<DepartmentFieldDefinition>(
    `/api/departments/${departmentId}/field-definitions`,
    { method: 'POST', body: JSON.stringify(input) },
  );
}

export async function updateFieldDefinition(
  id: string,
  input: UpdateFieldDefinitionInput,
): Promise<DepartmentFieldDefinition> {
  return request<DepartmentFieldDefinition>(`/api/field-definitions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function deleteFieldDefinition(id: string): Promise<void> {
  await request<void>(`/api/field-definitions/${id}`, { method: 'DELETE' });
}

// --- Technical sheets ---

export async function fetchTechnicalSheets(
  filters: TechnicalSheetFilters = {},
): Promise<PaginatedResponse<TechnicalSheet>> {
  const queryString = buildQueryString({
    departmentId: filters.departmentId,
    scheduleActivityId: filters.scheduleActivityId,
    status: filters.status,
    search: filters.search,
    page: filters.page,
    limit: filters.limit,
  });
  return request<PaginatedResponse<TechnicalSheet>>(`/api/technical-sheets${queryString}`);
}

export async function fetchTechnicalSheet(id: string): Promise<TechnicalSheet> {
  return request<TechnicalSheet>(`/api/technical-sheets/${id}`);
}

export function fetchTechnicalSheetExport({ departmentId, scheduleActivityId, status, search }: TechnicalSheetFilters) {
  const queryString = buildQueryString({ departmentId, scheduleActivityId, status, search });
  return request<SheetExportRow[]>(`/api/technical-sheets/export${queryString}`);
}

export async function fetchSchedule(): Promise<MaintenanceSchedule | null> {
  return (await request<{ current: MaintenanceSchedule | null }>('/api/schedule')).current;
}

export function fetchSchedulePrintReport(): Promise<SchedulePrintReport> {
  return request<SchedulePrintReport>('/api/schedule/report');
}

export async function uploadSchedule(file: File): Promise<MaintenanceSchedule> {
  if (file.size > 64 * 1024) throw new Error('Selecciona un archivo Excel de hasta 64 KB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const workbook = window.btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
  return request<MaintenanceSchedule>('/api/schedule', {
    method: 'POST',
    body: JSON.stringify({ filename: file.name, workbook }),
  });
}

export async function fetchScheduleWorkbook({
  departmentId, scheduleActivityId, status, search, sheetId,
}: TechnicalSheetFilters & { sheetId?: string } = {}): Promise<Blob | null> {
  const query = buildQueryString({ departmentId, scheduleActivityId, status, search, sheetId });
  const file = await requestRaw(`/api/schedule/workbook${query}`);
  return file.status === 204 ? null : file.blob();
}

export async function createTechnicalSheet(
  input: CreateTechnicalSheetInput,
): Promise<TechnicalSheet> {
  return request<TechnicalSheet>(`/api/technical-sheets`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateTechnicalSheet(
  id: string,
  input: UpdateTechnicalSheetInput,
): Promise<TechnicalSheet> {
  return request<TechnicalSheet>(`/api/technical-sheets/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function deleteTechnicalSheet(id: string): Promise<void> {
  await request<void>(`/api/technical-sheets/${id}`, { method: 'DELETE' });
}

// --- Metrics ---

export function fetchSupervision(period: SupervisionPeriod) {
  return request<SupervisionSummary>('/api/metrics/supervision?period=' + period);
}

export async function fetchDepartmentMetrics(departmentId?: string): Promise<DepartmentMetric[]> {
  const queryString = buildQueryString({ departmentId });
  return request<DepartmentMetric[]>(`/api/metrics/overview${queryString}`);
}
