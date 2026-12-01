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
import { FieldDefinitionsService } from './field-definitions.service';
import { CreateFieldDefinitionDto } from './dto/create-field-definition.dto';
import { UpdateFieldDefinitionDto } from './dto/update-field-definition.dto';
import { FieldDefinitionResponse } from './field-definitions.mapper';

@Controller()
export class FieldDefinitionsController {
  constructor(private readonly fieldDefinitionsService: FieldDefinitionsService) {}

  @Get('departments/:departmentId/field-definitions')
  findAll(
    @Param('departmentId', ParseUUIDPipe) departmentId: string,
    @Query('includeInactive') includeInactive?: string,
  ): Promise<FieldDefinitionResponse[]> {
    return this.fieldDefinitionsService.findAll(
      departmentId,
      includeInactive === 'true',
    );
  }

  @Post('departments/:departmentId/field-definitions')
  create(
    @Param('departmentId', ParseUUIDPipe) departmentId: string,
    @Body() dto: CreateFieldDefinitionDto,
  ): Promise<FieldDefinitionResponse> {
    return this.fieldDefinitionsService.create(departmentId, dto);
  }

  @Patch('field-definitions/:id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFieldDefinitionDto,
  ): Promise<FieldDefinitionResponse> {
    return this.fieldDefinitionsService.update(id, dto);
  }

  @Delete('field-definitions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.fieldDefinitionsService.remove(id);
  }
}
