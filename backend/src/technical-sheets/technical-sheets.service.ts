import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TechnicalSheetEventAction, TechnicalSheetStatus } from '@prisma/client';
import { TechnicalSheetsRepository } from './technical-sheets.repository';
import { DepartmentsService } from '../departments/departments.service';
import { FieldDefinitionsService } from '../field-definitions/field-definitions.service';
import { CreateTechnicalSheetDto } from './dto/create-technical-sheet.dto';
import { UpdateTechnicalSheetDto } from './dto/update-technical-sheet.dto';
import { TechnicalSheetQueryDto } from './dto/technical-sheet-query.dto';
import { MaintenanceDto } from './dto/maintenance.dto';
import {
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  toPaginatedResponse,
} from '../common/mappers/pagination.mapper';
import { toTechnicalSheetResponse } from './technical-sheets.mapper';
import { ExtraValues, validateExtraValues } from './helpers/extra-values.validator';
import { mergeExtraValues, toJsonRecord, toInputJsonValue } from './helpers/extra-values.merger';
import { buildTechnicalSheetWhere } from './helpers/technical-sheet.filter';
import { buildMaintenance, sheetChanges } from './helpers/maintenance';
import { activityChange } from '../schedule/schedule.mapper';

const REVISION_CONFLICT = 'La ficha cambió desde que la abriste. Vuelve a cargarla antes de guardar.';

@Injectable()
export class TechnicalSheetsService {
  constructor(
    private readonly repository: TechnicalSheetsRepository,
    private readonly departmentsService: DepartmentsService,
    private readonly fieldDefinitionsService: FieldDefinitionsService,
  ) {}

  async findAll(query: TechnicalSheetQueryDto) {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;
    const where = buildTechnicalSheetWhere(query);
    const { items, total } = await this.repository.findAll(where, page, limit);
    return toPaginatedResponse(items, page, limit, total, toTechnicalSheetResponse);
  }

  async findById(id: string) {
    return toTechnicalSheetResponse(await this.findOrThrow(id));
  }

  findForExport(query: TechnicalSheetQueryDto) {
    return this.repository.findForExport(buildTechnicalSheetWhere(query));
  }

  remove(id: string, author: string): Promise<void> {
    return this.repository.markDeleted(id, author);
  }

  async create(dto: CreateTechnicalSheetDto, author: string) {
    const department = await this.departmentsService.findById(dto.departmentId);
    const title = dto.title.trim();
    const assignedTo = dto.assignedTo.trim();
    const location = dto.location.trim();
    const notes = dto.notes?.trim() || null;
    const status = dto.status ?? TechnicalSheetStatus.ACTIVE;
    const maintenance = dto.maintenance ? buildMaintenance(dto.maintenance, status, notes) : null;
    const extraValues = await this.resolveExtras(dto.departmentId, {}, dto.extraValues, !!maintenance);
    const activity = await this.resolveScheduleActivity(dto.scheduleActivityId);

    return toTechnicalSheetResponse(await this.repository.create(department.code, dto.code ?? undefined, {
      department: { connect: { id: dto.departmentId } },
      ...(activity ? { scheduleActivity: { connect: { id: activity.id } } } : {}),
      title,
      assignedTo,
      location,
      status,
      notes,
      maintenance: maintenance ?? Prisma.DbNull,
      extraValues: toInputJsonValue(extraValues),
      history: {
        create: {
          revision: 0,
          action: TechnicalSheetEventAction.CREATED,
          author,
          changes: {
            ...sheetChanges({}, { title, assignedTo, location, status, notes, maintenance, extraValues }),
            ...activityChange(null, activity),
          },
        },
      },
    }));
  }

  async update(id: string, dto: UpdateTechnicalSheetDto, author: string) {
    const sheet = await this.findOrThrow(id);
    if (dto.revision != null && dto.revision !== sheet.revision) {
      throw new ConflictException(REVISION_CONFLICT);
    }

    const title = dto.title?.trim() ?? sheet.title;
    const assignedTo = dto.assignedTo?.trim() ?? sheet.assignedTo;
    const location = dto.location?.trim() ?? sheet.location;
    const notes = dto.notes === undefined ? sheet.notes : dto.notes?.trim() || null;
    const status = dto.status ?? sheet.status;
    const maintenanceInput = dto.maintenance ?? (sheet.maintenance as MaintenanceDto | null);
    const maintenance = maintenanceInput ? buildMaintenance(maintenanceInput, status, notes) : null;
    const previousExtras = toJsonRecord(sheet.extraValues) as Prisma.JsonObject;
    const extraValues = dto.extraValues
      ? await this.resolveExtras(sheet.departmentId, previousExtras, dto.extraValues, !!maintenance)
      : previousExtras;
    const activity = dto.scheduleActivityId === undefined || dto.scheduleActivityId === sheet.scheduleActivityId
      ? sheet.scheduleActivity : await this.resolveScheduleActivity(dto.scheduleActivityId);
    const changes = {
      ...sheetChanges(sheet, { title, assignedTo, location, status, notes, maintenance, extraValues }),
      ...activityChange(sheet.scheduleActivity, activity),
    };
    const note = dto.logNote?.trim() || null;
    const hasChanges = Object.keys(changes).length > 0;
    if (!hasChanges && !note) return toTechnicalSheetResponse(sheet);

    const closed = sheet.status !== TechnicalSheetStatus.ARCHIVED && status === TechnicalSheetStatus.ARCHIVED;
    const action = closed ? TechnicalSheetEventAction.CLOSED
      : hasChanges ? TechnicalSheetEventAction.UPDATED : TechnicalSheetEventAction.RECORDED;

    try {
      return toTechnicalSheetResponse(await this.repository.update(id, sheet.revision, {
        title,
        assignedTo,
        location,
        status,
        notes,
        ...(activity?.id !== sheet.scheduleActivity?.id
          ? { scheduleActivity: activity ? { connect: { id: activity.id } } : { disconnect: true } } : {}),
        maintenance: maintenance ?? Prisma.DbNull,
        extraValues: toInputJsonValue(extraValues),
        revision: { increment: 1 },
        history: {
          create: { revision: sheet.revision + 1, action, author, note, changes },
        },
      }));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2025', 'P2002'].includes(error.code)) {
        throw new ConflictException(REVISION_CONFLICT);
      }
      throw error;
    }
  }

  private async findOrThrow(id: string) {
    const sheet = await this.repository.findById(id);
    if (!sheet) throw new NotFoundException('Ficha técnica no encontrada.');
    return sheet;
  }

  private async resolveScheduleActivity(id?: string | null) {
    if (!id) return null;
    const activity = await this.repository.findScheduleActivity(id);
    if (!activity) throw new BadRequestException('La actividad del cronograma no existe.');
    return activity;
  }

  private async resolveExtras(
    departmentId: string,
    previous: ExtraValues,
    incoming: ExtraValues | undefined,
    structured: boolean,
  ): Promise<Prisma.JsonObject> {
    if (structured && incoming == null) return previous as Prisma.JsonObject;

    const definitions = await this.fieldDefinitionsService.findAll(departmentId, false);
    const candidate = mergeExtraValues(previous, incoming ?? {}, definitions);
    const rules = structured
      ? definitions.map((definition) => ({ ...definition, isRequired: false }))
      : definitions;
    const issues = validateExtraValues(rules, candidate);
    if (issues.length > 0) {
      throw new BadRequestException({ message: 'Los campos extras contienen errores.', details: issues });
    }

    return candidate as Prisma.JsonObject;
  }
}
