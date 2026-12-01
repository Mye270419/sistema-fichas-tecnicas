import type { ApiErrorBody, ErrorDetail } from './types';

export const UNEXPECTED_ERROR_MESSAGE = 'Ocurrió un error inesperado. Intente de nuevo.';

/**
 * Error controlado de la capa HTTP: conserva el estado y los detalles
 * por campo devueltos por el filtro global de excepciones del backend.
 */
export class ApiRequestError extends Error {
  readonly status: number;
  readonly details: ErrorDetail[];

  constructor(message: string, status: number, details: ErrorDetail[] = []) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.details = details;
  }
}

/** Convierte cualquier error capturado en un mensaje apto para la interfaz. */
export function toErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return UNEXPECTED_ERROR_MESSAGE;
}

/** Agrupa los detalles por campo para pintar errores individuales de input. */
export function toFieldErrors(details: ErrorDetail[]): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const detail of details) {
    if (!(detail.fieldKey in fieldErrors)) {
      fieldErrors[detail.fieldKey] = detail.message;
    }
  }
  return fieldErrors;
}

/** Extrae el mensaje normalizado del cuerpo de error de la API. */
export function extractApiErrorMessage(body: ApiErrorBody | null): string | null {
  if (!body) {
    return null;
  }
  if (typeof body.message === 'string' && body.message.trim().length > 0) {
    return body.message;
  }
  return null;
}
