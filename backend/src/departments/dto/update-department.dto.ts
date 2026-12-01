import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateDepartmentDto } from './create-department.dto';

/**
 * Actualización parcial: el código es inmutable para no romper
 * el prefijo de los códigos de ficha técnica existentes.
 */
export class UpdateDepartmentDto extends OmitType(PartialType(CreateDepartmentDto), [
  'code',
] as const) {}
