import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateFieldDefinitionDto } from './create-field-definition.dto';

/**
 * Actualización parcial: `fieldKey` es inmutable porque es la llave
 * usada dentro del JSONB `extraValues` de las fichas técnicas.
 */
export class UpdateFieldDefinitionDto extends PartialType(
  OmitType(CreateFieldDefinitionDto, ['fieldKey'] as const),
) {}
