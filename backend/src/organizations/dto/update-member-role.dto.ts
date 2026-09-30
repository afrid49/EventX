import { IsEnum } from 'class-validator';

import {
  OrganizationRole,
} from '../../generated/prisma/enums.js';

export class UpdateMemberRoleDto {
  @IsEnum(OrganizationRole)
  role: OrganizationRole;
}
