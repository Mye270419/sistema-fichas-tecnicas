import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { TechnicalSheetsService } from './technical-sheets.service';
import { CreateTechnicalSheetDto } from './dto/create-technical-sheet.dto';
import { UpdateTechnicalSheetDto } from './dto/update-technical-sheet.dto';
import { TechnicalSheetQueryDto } from './dto/technical-sheet-query.dto';
import { TechnicalSheetResponse } from './technical-sheets.mapper';
import { PaginatedResponse } from '../common/mappers/pagination.mapper';
import { AuthenticatedRequest } from '../auth/auth.guard';

/**
 * Controlador delgado: enruta, valida parámetros HTTP y delega
 * toda la lógica de negocio en `TechnicalSheetsService`.
 */
@Controller('technical-sheets')
export class TechnicalSheetsController {
  constructor(private readonly technicalSheetsService: TechnicalSheetsService) {}

  @Get()
  findAll(
    @Query() query: TechnicalSheetQueryDto,
  ): Promise<PaginatedResponse<TechnicalSheetResponse>> {
    return this.technicalSheetsService.findAll(query);
  }

  @Get('export')
  findForExport(@Query() query: TechnicalSheetQueryDto) {
    return this.technicalSheetsService.findForExport(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<TechnicalSheetResponse> {
    return this.technicalSheetsService.findById(id);
  }

  @Post()
  create(@Body() dto: CreateTechnicalSheetDto, @Req() request: AuthenticatedRequest): Promise<TechnicalSheetResponse> {
    return this.technicalSheetsService.create(dto, request.session.username);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTechnicalSheetDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<TechnicalSheetResponse> {
    return this.technicalSheetsService.update(id, dto, request.session.username);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string, @Req() request: AuthenticatedRequest): Promise<void> {
    return this.technicalSheetsService.remove(id, request.session.username);
  }
}
