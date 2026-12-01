import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { DepartmentFieldType } from '@prisma/client';

export const FIELD_KEY_PATTERN = /^[a-z][a-zA-Z0-9]*$/;
export const FIELD_KEY_MESSAGE =
  'La clave del campo debe empezar con minúscula y contener solo letras y números (camelCase).';

export class CreateFieldDefinitionDto {
  @Matches(FIELD_KEY_PATTERN, { message: FIELD_KEY_MESSAGE })
  fieldKey!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  label!: string;

  @IsEnum(DepartmentFieldType)
  fieldType!: DepartmentFieldType;

  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  // Opciones permitidas únicamente para fieldType = SELECT (validado en el servicio).
  @IsOptional()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(80, { each: true })
  options?: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
