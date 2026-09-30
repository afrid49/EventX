import {
  IsEmail,
  IsEnum,
} from 'class-validator';

import {
  OrganizationRole,
} from '../../generated/prisma/enums.js';

export class AddMemberDto {
  @IsEmail()
  email: string;

  @IsEnum(OrganizationRole)
  role: OrganizationRole;
}
