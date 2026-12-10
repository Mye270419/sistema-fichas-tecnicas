import { Body, Controller, Get, HttpStatus, Post, Query, Req, Res, StreamableFile } from '@nestjs/common';
import { IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';
import type { Response } from 'express';
import { AuthenticatedRequest } from '../auth/auth.guard';
import { TechnicalSheetQueryDto } from '../technical-sheets/dto/technical-sheet-query.dto';
import { ScheduleService } from './schedule.service';

class ImportScheduleDto {
  @IsString()
  @MaxLength(180)
  @Matches(/^[^/\\\u0000-\u001F]+\.xlsx$/i)
  filename!: string;

  @IsString()
  @MaxLength(87384)
  @Matches(/^[a-zA-Z0-9+/]+={0,2}$/)
  workbook!: string;
}

class ScheduleExportQueryDto extends TechnicalSheetQueryDto {
  @IsOptional()
  @IsUUID()
  sheetId?: string;
}

@Controller('schedule')
export class ScheduleController {
  constructor(private readonly schedules: ScheduleService) {}

  @Get()
  async current() {
    return { current: await this.schedules.current() };
  }

  @Post()
  import(@Body() input: ImportScheduleDto, @Req() request: AuthenticatedRequest) {
    return this.schedules.import(input.filename, input.workbook, request.session.username);
  }

  @Get('workbook')
  async export(@Query() query: ScheduleExportQueryDto, @Res({ passthrough: true }) response: Response) {
    const workbook = await this.schedules.export(query);
    if (!workbook) {
      response.status(HttpStatus.NO_CONTENT);
      return;
    }
    return new StreamableFile(Buffer.from(workbook), {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: 'attachment; filename="LAFAR_Cronograma_y_fichas.xlsx"',
    });
  }

  @Get('report')
  report() {
    return this.schedules.report();
  }
}
