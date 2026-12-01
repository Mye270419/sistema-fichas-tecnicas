import { HttpException, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';

interface PrismaErrorMapping {
  status: HttpStatus;
  message: string;
}

const PRISMA_ERROR_MAPPINGS: Readonly<Record<string, PrismaErrorMapping>> = {
  P2002: { status: HttpStatus.CONFLICT, message: 'El valor ingresado ya está en uso.' },
  P2025: { status: HttpStatus.NOT_FOUND, message: 'El recurso solicitado no fue encontrado.' },
  P2003: {
    status: HttpStatus.CONFLICT,
    message: 'No se puede eliminar: el registro tiene datos relacionados.',
  },
  P2023: { status: HttpStatus.BAD_REQUEST, message: 'El identificador recibido no es válido.' },
};

function isPrismaKnownRequestError(exception: unknown): exception is Prisma.PrismaClientKnownRequestError {
  return exception instanceof Prisma.PrismaClientKnownRequestError;
}

function isPrismaValidationError(exception: unknown): exception is Prisma.PrismaClientValidationError {
  return exception instanceof Prisma.PrismaClientValidationError;
}

/**
 * Traduce errores conocidos de Prisma a `HttpException` con mensajes aptos
 * para la interfaz. Devuelve `null` cuando el error no es reconocido.
 */
export function mapPrismaErrorToHttpException(exception: unknown): HttpException | null {
  if (isPrismaKnownRequestError(exception)) {
    const mapping = PRISMA_ERROR_MAPPINGS[exception.code];
    if (mapping) {
      return new HttpException(mapping.message, mapping.status);
    }
    return new HttpException('Error de integridad en la base de datos.', HttpStatus.CONFLICT);
  }

  if (isPrismaValidationError(exception)) {
    return new HttpException(
      'Los datos enviados no son válidos para la operación solicitada.',
      HttpStatus.BAD_REQUEST,
    );
  }

  return null;
}
