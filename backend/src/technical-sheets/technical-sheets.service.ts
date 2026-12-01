import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TechnicalSheetStatus } from '@prisma/client';
import { TechnicalSheetsRepository } from './technical-sheets.repository';
import { DepartmentsService } from '../departments/departments.service';
import { FieldDefinitionsService } from '../field-definitions/field-definitions.service';
import { CreateTechnicalSheetDto } from './dto/create-technical-sheet.dto';
import { UpdateTechnicalSheetDto } from './dto/update-technical-sheet.dto';
import { TechnicalSheetQueryDto } from './dto/technical-sheet-query.dto';
import {
  PaginatedResponse,
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  toPaginatedResponse,
} from '../common/mappers/pagination.mapper';
import {
  TechnicalSheetResponse,
  toTechnicalSheetResponse,
} from './technical-sheets.mapper';
import {
  ExtraValues,
  FieldDefinitionInput,
  validateExtraValues,
} from './helpers/extra-values.validator';
import {
  coerceExtraValues,
  mergeExtraValues,
  toJsonRecord,
  toInputJsonValue,
} from './helpers/extra-values.merger';
import { nextSheetCode } from './helpers/sheet-code.generator';
import { buildTechnicalSheetWhere } from './helpers/technical-sheet.filter';
import { ErrorDetail } from '../common/filters/global-exception.filter';

const EXTRA_VALUES_ERROR_MESSAGE = 'Los campos extras contienen errores.';

@Injectable()
export class TechnicalSheetsService {
  constructor(
    private readonly repository: TechnicalSheetsRepository,
    private readonly departmentsService: DepartmentsService,
    private readonly fieldDefinitionsService: FieldDefinitionsService,
  ) {}

  async findAll(
    query: TechnicalSheetQueryDto,
  ): Promise<PaginatedResponse<TechnicalSheetResponse>> {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;

    const where = buildTechnicalSheetWhere({
      departmentId: query.departmentId,
      status: query.status,
      search: query.search,
    });

    const { items, total } = await this.repository.findAll(where, page, limit);
    return toPaginatedResponse(items, page, limit, total, toTechnicalSheetResponse);
  }

  async findById(id: string): Promise<TechnicalSheetResponse> {
    const sheet = await this.findOrThrow(id);
    return toTechnicalSheetResponse(sheet);
  }

  async create(dto: CreateTechnicalSheetDto): Promise<TechnicalSheetResponse> {
    await this.departmentsService.findById(dto.departmentId);
    const definitions = await this.loadActiveDefinitions(dto.departmentId);

    const incomingValues: ExtraValues = dto.extraValues ?? {};
    this.assertExtraValuesAreValid(validateExtraValues(definitions, incomingValues));

    const code = dto.code ?? (await this.generateSheetCode(dto.departmentId));
    await this.ensureCodeIsAvailable(code);

    const sheet = await this.repository.create({
      code,
      department: { connect: { id: dto.departmentId } },
      title: dto.title.trim(),
      assignedTo: dto.assignedTo.trim(),
      location: dto.location.trim(),
      status: dto.status ?? TechnicalSheetStatus.ACTIVE,
      notes: dto.notes ?? null,
      extraValues: toInputJsonValue(coerceExtraValues(definitions, incomingValues)),
    });

    return toTechnicalSheetResponse(sheet);
  }

  async update(
    id: string,
    dto: UpdateTechnicalSheetDto,
  ): Promise<TechnicalSheetResponse> {
    const sheet = await this.findOrThrow(id);
    const definitions = await this.loadActiveDefinitions(sheet.departmentId);

    // Se fusionan valores históricos y enviados para no perder el historial
    // de campos desactivados o eliminados, y se valida el resultado final.
    const candidateValues = mergeExtraValues(
      toJsonRecord(sheet.extraValues),
      dto.extraValues ?? {},
      definitions,
    );
    this.assertExtraValuesAreValid(validateExtraValues(definitions, candidateValues));

    const updated = await this.repository.update(sheet.id, {
      title: dto.title?.trim(),
      assignedTo: dto.assignedTo?.trim(),
      location: dto.location?.trim(),
      status: dto.status,
      notes: dto.notes,
      extraValues: toInputJsonValue(candidateValues),
    });

    return toTechnicalSheetResponse(updated);
  }

  async remove(id: string): Promise<void> {
    const sheet = await this.findOrThrow(id);
    await this.repository.delete(sheet.id);
  }

  private async findOrThrow(id: string) {
    const sheet = await this.repository.findById(id);
    if (!sheet) {
      throw new NotFoundException('Ficha técnica no encontrada.');
    }
    return sheet;
  }

  private async loadActiveDefinitions(
    departmentId: string,
  ): Promise<FieldDefinitionInput[]> {
    return this.fieldDefinitionsService.findAll(departmentId, false);
  }

  private async generateSheetCode(departmentId: string): Promise<string> {
    const department = await this.departmentsService.findById(departmentId);
    const lastCode = await this.repository.findLastCodeForDepartment(department.code);
    return nextSheetCode(department.code, lastCode);
  }

  private async ensureCodeIsAvailable(code: string): Promise<void> {
    const existing = await this.repository.findByCode(code);
    if (existing) {
      throw new ConflictException(`El código ${code} ya está en uso.`);
    }
  }

  private assertExtraValuesAreValid(issues: ErrorDetail[]): void {
    if (issues.length > 0) {
      throw new BadRequestException({
        message: EXTRA_VALUES_ERROR_MESSAGE,
        details: issues,
      });
    }
  }
}
