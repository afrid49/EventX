import {
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';

export class VerifyEmailDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  token: string;
}
