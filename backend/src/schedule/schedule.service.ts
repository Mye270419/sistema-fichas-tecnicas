import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'node:crypto';
import { buildTechnicalSheetWhere, type TechnicalSheetFilters } from '../technical-sheets/helpers/technical-sheet.filter';
import { GanttWorkbookError, readGanttActivities, writeGanttReport, type GanttActivityInput } from './gantt-workbook';
import { toScheduleActivity } from './schedule.mapper';
import { ScheduleRepository } from './schedule.repository';
import { buildGanttExport } from './schedule-report';
import { buildGanttPrintLayout } from './gantt-print';
import { toTechnicalSheetResponse } from '../technical-sheets/technical-sheets.mapper';

@Injectable()
export class ScheduleService {
  constructor(
    private readonly repository: ScheduleRepository,
    private readonly config: ConfigService,
  ) {}

  async current(scheduleId?: string) {
    const current = await this.repository.current(scheduleId);
    if (!current) return null;
    const { activities, sourceHash, ...schedule } = current;
    const [[registered, completed], computerProgress] = await Promise.all([
      this.repository.countSheets(current.id),
      this.repository.computerProgress(current.id),
    ]);
    const toCountMap = (groups: typeof registered) =>
      new Map(groups.map(({ scheduleActivityId, _count }) => [scheduleActivityId, _count._all]));
    const totals = toCountMap(registered);
    const closures = toCountMap(completed);
    return {
      ...schedule,
      computerProgress,
      printLayout: buildGanttPrintLayout(activities, sourceHash, this.config.get<string>('LAFAR_GANTT_PRINT_LABELS')),
      activities: activities.map((activity) => ({
        ...toScheduleActivity(activity),
        total: totals.get(activity.id) ?? 0,
        closed: closures.get(activity.id) ?? 0,
      })),
    };
  }

  async import(filename: string, encoded: string, importedBy: string) {
    const workbook = Buffer.from(encoded, 'base64');
    if (!workbook.length || workbook.length > 64 * 1024 || workbook.toString('base64') !== encoded) {
      throw new BadRequestException('Selecciona un archivo Excel válido de hasta 64 KB.');
    }
    let activities: GanttActivityInput[];
    try {
      activities = readGanttActivities(workbook);
    } catch (error) {
      const message = error instanceof GanttWorkbookError ? error.message : 'El archivo no es un Excel de cronograma válido.';
      throw new BadRequestException(message);
    }
    const hash = createHash('sha256').update(workbook).digest('hex');
    const id = await this.repository.import(filename, hash, workbook, importedBy, activities);
    return this.current(id);
  }

  async export(query: TechnicalSheetFilters & { sheetId?: string }) {
    const sheets = await this.repository.exportSheets({
      ...buildTechnicalSheetWhere(query),
      ...(query.sheetId ? { id: query.sheetId } : {}),
    });
    if (query.sheetId && !sheets.length) throw new NotFoundException('Ficha técnica no encontrada.');
    const source = await this.repository.workbook(
      query.sheetId || query.scheduleActivityId ? sheets[0]?.scheduleActivity?.scheduleId : undefined,
    );
    if (!source) return null;
    const printLayout = buildGanttPrintLayout(
      source.activities, source.sourceHash, this.config.get<string>('LAFAR_GANTT_PRINT_LABELS'),
    );
    return writeGanttReport(source.workbook, buildGanttExport(sheets), printLayout);
  }

  async report() {
    const schedule = await this.repository.current();
    if (!schedule) throw new NotFoundException('Importa un cronograma para exportar el PDF.');

    const sheets = await this.repository.exportSheets({ scheduleActivity: { scheduleId: schedule.id } });
    const departments = [...new Set(sheets.map((sheet) => sheet.departmentId))];
    const definitions = departments.length ? await this.repository.fieldDefinitions(departments) : [];
    return {
      printLayout: buildGanttPrintLayout(
        schedule.activities, schedule.sourceHash, this.config.get<string>('LAFAR_GANTT_PRINT_LABELS'),
      ),
      sheets: sheets.map(toTechnicalSheetResponse),
      definitions,
    };
  }
}
