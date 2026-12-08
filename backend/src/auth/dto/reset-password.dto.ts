import {
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';

import { IsStrongPassword } from '../../common/validators/is-strong-password.js';

export class ResetPasswordDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  token: string;

  @IsString()
  @IsStrongPassword()
  password: string;
}
