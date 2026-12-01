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
} from '@nestjs/common';
import { TechnicalSheetsService } from './technical-sheets.service';
import { CreateTechnicalSheetDto } from './dto/create-technical-sheet.dto';
import { UpdateTechnicalSheetDto } from './dto/update-technical-sheet.dto';
import { TechnicalSheetQueryDto } from './dto/technical-sheet-query.dto';
import { TechnicalSheetResponse } from './technical-sheets.mapper';
import { PaginatedResponse } from '../common/mappers/pagination.mapper';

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

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<TechnicalSheetResponse> {
    return this.technicalSheetsService.findById(id);
  }

  @Post()
  create(@Body() dto: CreateTechnicalSheetDto): Promise<TechnicalSheetResponse> {
    return this.technicalSheetsService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTechnicalSheetDto,
  ): Promise<TechnicalSheetResponse> {
    return this.technicalSheetsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.technicalSheetsService.remove(id);
  }
}
