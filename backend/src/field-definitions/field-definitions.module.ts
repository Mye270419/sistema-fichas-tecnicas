import { Module } from '@nestjs/common';
import { FieldDefinitionsController } from './field-definitions.controller';
import { FieldDefinitionsService } from './field-definitions.service';
import { FieldDefinitionsRepository } from './field-definitions.repository';
import { DepartmentsModule } from '../departments/departments.module';

@Module({
  imports: [DepartmentsModule],
  controllers: [FieldDefinitionsController],
  providers: [FieldDefinitionsService, FieldDefinitionsRepository],
  exports: [FieldDefinitionsService],
})
export class FieldDefinitionsModule {}
