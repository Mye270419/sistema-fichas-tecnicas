import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { TechnicalSheetStatus } from '@prisma/client';
import { MaintenanceDto } from './maintenance.dto';

const trimText = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export const SHEET_CODE_PATTERN = /^[A-Z0-9]{2,10}-\d{1,6}$/;
export const SHEET_CODE_MESSAGE =
  'El código debe tener el formato DEPARTAMENTO-0001 (letras mayúsculas, números y guion).';

export class CreateTechnicalSheetDto {
  // Opcional: si no se envía, el servicio lo genera automáticamente (ej: CONT-0001).
  @IsOptional()
  @Matches(SHEET_CODE_PATTERN, { message: SHEET_CODE_MESSAGE })
  code?: string;

  @IsUUID()
  departmentId!: string;

  @IsOptional()
  @IsUUID()
  scheduleActivityId?: string | null;

  @IsString()
  @Transform(trimText)
  @MinLength(3)
  @MaxLength(120)
  title!: string;

  @IsString()
  @Transform(trimText)
  @MinLength(2)
  @MaxLength(80)
  assignedTo!: string;

  @IsString()
  @Transform(trimText)
  @MinLength(2)
  @MaxLength(120)
  location!: string;

  @IsOptional()
  @IsEnum(TechnicalSheetStatus)
  status?: TechnicalSheetStatus;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  // Valores de los campos extras dinámicos: se validan contra las
  // definiciones activas del departamento en el servicio de negocio.
  @IsOptional()
  @IsObject()
  extraValues?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => MaintenanceDto)
  maintenance?: MaintenanceDto;
}
