import { Module } from '@nestjs/common';
import { TechnicalSheetsController } from './technical-sheets.controller';
import { TechnicalSheetsService } from './technical-sheets.service';
import { TechnicalSheetsRepository } from './technical-sheets.repository';
import { DepartmentsModule } from '../departments/departments.module';
import { FieldDefinitionsModule } from '../field-definitions/field-definitions.module';

@Module({
  imports: [DepartmentsModule, FieldDefinitionsModule],
  controllers: [TechnicalSheetsController],
  providers: [TechnicalSheetsService, TechnicalSheetsRepository],
  exports: [TechnicalSheetsService],
})
export class TechnicalSheetsModule {}
