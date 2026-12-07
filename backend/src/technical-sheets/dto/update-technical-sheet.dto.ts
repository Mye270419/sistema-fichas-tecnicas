import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { CreateTechnicalSheetDto } from './create-technical-sheet.dto';

/**
 * Actualización parcial: `code` y `departmentId` son inmutables porque
 * el código derivaría un nuevo prefijo y las fichas históricas conservan
 * su relación con el departamento original.
 */
export class UpdateTechnicalSheetDto extends PartialType(
  OmitType(CreateTechnicalSheetDto, ['code', 'departmentId'] as const),
) {
  @IsOptional()
  @IsInt()
  @Min(0)
  revision?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  logNote?: string;
}
