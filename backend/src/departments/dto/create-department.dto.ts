import {
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export const DEPARTMENT_CODE_PATTERN = /^[A-Z0-9]{2,10}$/;
export const DEPARTMENT_CODE_MESSAGE =
  'El código debe tener entre 2 y 10 caracteres (letras mayúsculas o números).';

export class CreateDepartmentDto {
  @Matches(DEPARTMENT_CODE_PATTERN, { message: DEPARTMENT_CODE_MESSAGE })
  code!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
