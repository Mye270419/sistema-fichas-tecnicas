import { Injectable, NotFoundException } from '@nestjs/common';
import { DepartmentFieldDefinition, Prisma } from '@prisma/client';
import { FieldDefinitionsRepository } from './field-definitions.repository';
import { DepartmentsService } from '../departments/departments.service';
import { CreateFieldDefinitionDto } from './dto/create-field-definition.dto';
import { UpdateFieldDefinitionDto } from './dto/update-field-definition.dto';
import {
  FieldDefinitionResponse,
  buildFieldDefinitionWhere,
  toFieldDefinitionResponse,
} from './field-definitions.mapper';
import {
  resolveNextDisplayOrder,
  validateAndNormalizeSelectOptions,
} from './field-definitions.utils';

@Injectable()
export class FieldDefinitionsService {
  constructor(
    private readonly repository: FieldDefinitionsRepository,
    private readonly departmentsService: DepartmentsService,
  ) {}

  async findAll(
    departmentId: string,
    includeInactive: boolean,
  ): Promise<FieldDefinitionResponse[]> {
    await this.departmentsService.findById(departmentId);
    const where = buildFieldDefinitionWhere(departmentId, includeInactive);
    const definitions = await this.repository.findAll(where);
    return definitions.map(toFieldDefinitionResponse);
  }

  async create(
    departmentId: string,
    dto: CreateFieldDefinitionDto,
  ): Promise<FieldDefinitionResponse> {
    await this.departmentsService.findById(departmentId);

    const options = validateAndNormalizeSelectOptions(dto.fieldType, dto.options);
    const maxOrder = await this.repository.findMaxDisplayOrder(departmentId);
    const displayOrder = dto.displayOrder ?? resolveNextDisplayOrder(maxOrder);

    const definition = await this.repository.create({
      departmentId,
      fieldKey: dto.fieldKey,
      label: dto.label.trim(),
      fieldType: dto.fieldType,
      isRequired: dto.isRequired ?? false,
      options: options ?? undefined,
      displayOrder,
      isActive: dto.isActive ?? true,
    });

    return toFieldDefinitionResponse(definition);
  }

  async update(
    id: string,
    dto: UpdateFieldDefinitionDto,
  ): Promise<FieldDefinitionResponse> {
    const definition = await this.findOrThrow(id);

    const nextFieldType = dto.fieldType ?? definition.fieldType;
    const nextOptions = validateAndNormalizeSelectOptions(
      nextFieldType,
      dto.options ?? (definition.options as unknown) ?? undefined,
    );

    const updated = await this.repository.update(id, {
      label: dto.label?.trim(),
      fieldType: dto.fieldType,
      isRequired: dto.isRequired,
      options: nextOptions ?? Prisma.DbNull,
      displayOrder: dto.displayOrder,
      isActive: dto.isActive,
    });

    return toFieldDefinitionResponse(updated);
  }

  async remove(id: string): Promise<void> {
    await this.findOrThrow(id);
    await this.repository.delete(id);
  }

  private async findOrThrow(id: string): Promise<DepartmentFieldDefinition> {
    const definition = await this.repository.findById(id);
    if (!definition) {
      throw new NotFoundException('Definición de campo no encontrada.');
    }
    return definition;
  }
}
