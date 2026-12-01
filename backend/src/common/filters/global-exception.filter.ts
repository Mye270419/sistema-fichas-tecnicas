import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { mapPrismaErrorToHttpException } from '../utils/prisma-error.util';

export interface ErrorDetail {
  fieldKey: string;
  message: string;
}

export interface ErrorPayload {
  statusCode: number;
  message: string;
  details?: ErrorDetail[];
  timestamp: string;
  path: string;
}

const FALLBACK_ERROR_MESSAGE = 'Ocurrió un error inesperado. Intente de nuevo.';

function extractValidationDetails(exception: HttpException): ErrorDetail[] | undefined {
  const response = exception.getResponse();

  if (typeof response === 'string') {
    return undefined;
  }

  if (typeof response === 'object' && response !== null && 'details' in response) {
    const details = (response as { details?: unknown }).details;
    if (Array.isArray(details)) {
      return details as ErrorDetail[];
    }
  }

  return undefined;
}

function resolveHttpMessage(exception: HttpException): string {
  const response = exception.getResponse();

  if (typeof response === 'string') {
    return response;
  }

  if (typeof response === 'object' && response !== null && 'message' in response) {
    const message = (response as { message?: unknown }).message;
    if (typeof message === 'string') {
      return message;
    }
    if (Array.isArray(message)) {
      return message.join(' | ');
    }
  }

  return exception.message;
}

/**
 * Construye el cuerpo de error normalizado para cualquier excepción.
 * Función pura: facilita las pruebas unitarias del filtro global.
 */
export function buildErrorPayload(
  exception: unknown,
  requestPath: string,
  timestamp: Date = new Date(),
): ErrorPayload {
  if (exception instanceof HttpException) {
    const details = extractValidationDetails(exception);
    const payload: ErrorPayload = {
      statusCode: exception.getStatus(),
      message: resolveHttpMessage(exception),
      timestamp: timestamp.toISOString(),
      path: requestPath,
    };
    return details && details.length > 0 ? { ...payload, details } : payload;
  }

  const prismaError = mapPrismaErrorToHttpException(exception);
  if (prismaError) {
    return {
      statusCode: prismaError.getStatus(),
      message: resolveHttpMessage(prismaError),
      timestamp: timestamp.toISOString(),
      path: requestPath,
    };
  }

  return {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    message: FALLBACK_ERROR_MESSAGE,
    timestamp: timestamp.toISOString(),
    path: requestPath,
  };
}

/**
 * Filtro global de excepciones: centraliza la respuesta de errores
 * con un único contrato `{ statusCode, message, details?, timestamp, path }`.
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const payload = buildErrorPayload(exception, request.url);
    response.status(payload.statusCode).json(payload);
  }
}
