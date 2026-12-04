// PROMO-CATALOGO: body de POST /promociones y PUT /promociones/:id: `{ title, description, schedule }`. Los textos se
// recortan antes de validar, así un texto solo con espacios cuenta como vacío y el largo es el del texto guardado.
// `schedule` (días y horarios) es opcional: vacío o null = no se muestra.
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  DESCRIPTION_REQUIRED,
  DESCRIPTION_TOO_LONG,
  MAX_DESCRIPTION_LENGTH,
  MAX_SCHEDULE_LENGTH,
  MAX_TITLE_LENGTH,
  SCHEDULE_TOO_LONG,
  TITLE_REQUIRED,
  TITLE_TOO_LONG,
} from '../../domain/promotion-catalog.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class PromotionDto {
  @Transform(trim)
  @IsString({ message: TITLE_REQUIRED })
  @IsNotEmpty({ message: TITLE_REQUIRED })
  @MaxLength(MAX_TITLE_LENGTH, { message: TITLE_TOO_LONG })
  title!: string;

  @Transform(trim)
  @IsString({ message: DESCRIPTION_REQUIRED })
  @IsNotEmpty({ message: DESCRIPTION_REQUIRED })
  @MaxLength(MAX_DESCRIPTION_LENGTH, { message: DESCRIPTION_TOO_LONG })
  description!: string;

  @Transform(trim)
  @IsOptional()
  @IsString({ message: SCHEDULE_TOO_LONG })
  @MaxLength(MAX_SCHEDULE_LENGTH, { message: SCHEDULE_TOO_LONG })
  schedule?: string | null;
}
