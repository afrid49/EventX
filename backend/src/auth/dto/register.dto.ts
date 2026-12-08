
import { Transform } from 'class-transformer';

import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import { IsStrongPassword } from '../../common/validators/is-strong-password.js';

export class RegisterDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  @MinLength(4, { message: 'Name must be at least 4 characters' })
  @MaxLength(100, { message: 'Name cannot exceed 100 characters' })
  @Matches(
    /^[\p{L}\p{M}]+(?:[ .'-][\p{L}\p{M}]+)*$/u,
    { message: 'Name must contain letters only' },
  )
  name: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Email is required' })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @MaxLength(254, { message: 'Email cannot exceed 254 characters' })
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  @IsStrongPassword()
  password: string;
}
