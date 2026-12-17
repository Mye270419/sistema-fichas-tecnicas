import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

const equipmentTypes = ['DESKTOP', 'LAPTOP', 'MAC', 'PRINTER', 'PERIPHERAL', 'OTHER'] as const;
const backupStatuses = ['PENDING', 'DONE', 'NOT_DONE', 'NOT_APPLICABLE'] as const;

function OptionalText(maxLength: number) {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value),
    IsOptional(),
    IsString(),
    MaxLength(maxLength),
  );
}

export class MaintenanceDto {
  @IsIn(equipmentTypes)
  equipmentType!: typeof equipmentTypes[number];

  @OptionalText(150)
  brand?: string;

  @OptionalText(120)
  serialNumber?: string;

  @OptionalText(120)
  assetCode?: string;

  @OptionalText(150)
  processor?: string;

  @OptionalText(120)
  ram?: string;

  @OptionalText(500)
  internalStorage?: string;

  @OptionalText(200)
  screen?: string;

  @OptionalText(200)
  keyboard?: string;

  @OptionalText(2000)
  linkedPrinters?: string;

  @OptionalText(2000)
  peripherals?: string;

  @IsIn(backupStatuses)
  backupStatus!: typeof backupStatuses[number];

  @OptionalText(200)
  backupName?: string;

  @OptionalText(40)
  backupSize?: string;

  @OptionalText(2000)
  filesToKeep?: string;

  @OptionalText(4000)
  resolution?: string;

  @OptionalText(2000)
  installedPrograms?: string;

  @IsOptional()
  @IsBoolean()
  restored?: boolean;
}
