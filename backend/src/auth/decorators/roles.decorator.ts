import { SetMetadata } from '@nestjs/common';

import { UserRole } from '../../generated/prisma/enums.js';

export const USER_ROLES_KEY = 'user_roles';

export const UserRoles = (...roles: UserRole[]) =>
  SetMetadata(USER_ROLES_KEY, roles);
