
import { Type } from 'class-transformer';

import {
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CheckInDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  token!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  eventId!: number;
}
